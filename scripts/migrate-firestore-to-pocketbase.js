const FIREBASE_PROJECT_ID = "studymap-caogiatue-160413";
const DEFAULT_POCKETBASE_URL = "https://222.255.180.168.sslip.io";
const STORE_ROUTE = "/api/studymap/store";
const STORE_PROBE_PATH = "studyMapHealthChecks/probe";
const PAGE_SIZE = 200;

function firebaseCredentials() {
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (encoded && raw) {
    throw new Error("Chỉ cấu hình một trong FIREBASE_SERVICE_ACCOUNT hoặc FIREBASE_SERVICE_ACCOUNT_BASE64.");
  }
  if (!encoded && !raw) {
    throw new Error("Thiếu FIREBASE_SERVICE_ACCOUNT hoặc FIREBASE_SERVICE_ACCOUNT_BASE64.");
  }

  let credentials;
  try {
    credentials = encoded
      ? JSON.parse(Buffer.from(encoded, "base64").toString("utf8"))
      : JSON.parse(raw);
  } catch (error) {
    throw new Error("Firebase service account không phải JSON hợp lệ.", { cause: error });
  }
  if (credentials?.project_id !== FIREBASE_PROJECT_ID
    || typeof credentials.private_key !== "string"
    || typeof credentials.client_email !== "string") {
    throw new Error(`Firebase service account phải thuộc project ${FIREBASE_PROJECT_ID}.`);
  }
  credentials = {
    ...credentials,
    private_key: credentials.private_key.replace(/\\n/g, "\n").trim()
  };
  if (!credentials.private_key.startsWith("-----BEGIN PRIVATE KEY-----")
    && !credentials.private_key.startsWith("-----BEGIN RSA PRIVATE KEY-----")) {
    throw new Error("Firebase service account private_key không đúng định dạng PEM.");
  }
  return credentials;
}

function validDocumentPath(path) {
  if (typeof path !== "string" || path.length > 900) return false;
  const segments = path.split("/");
  return segments.length >= 2
    && segments.length % 2 === 0
    && segments.every((segment) => /^[A-Za-z0-9_-]{1,200}$/.test(segment));
}

function serializeValue(value) {
  if (value === undefined) return undefined;
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.toDate === "function") {
    const date = value.toDate();
    if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
      throw new TypeError("Firestore trả về Timestamp không hợp lệ.");
    }
    return date.toISOString();
  }
  if (Array.isArray(value)) return value.map((item) => serializeValue(item) ?? null);
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Gặp kiểu dữ liệu Firestore chưa được hỗ trợ khi di chuyển.");
    }
    return Object.fromEntries(Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => [key, serializeValue(item)]));
  }
  throw new TypeError("Gặp kiểu dữ liệu không thể chuyển sang JSON khi di chuyển.");
}

async function* walkCollection(collection, documentIdField) {
  let cursor = null;
  while (true) {
    let query = collection.orderBy(documentIdField).limit(PAGE_SIZE);
    if (cursor) query = query.startAfter(cursor);
    const snapshot = await query.get();
    if (snapshot.empty) return;
    cursor = snapshot.docs[snapshot.docs.length - 1];
    for (const document of snapshot.docs) {
      yield document;
      const childCollections = await document.ref.listCollections();
      for (const childCollection of childCollections) {
        yield* walkCollection(childCollection, documentIdField);
      }
    }
    if (snapshot.docs.length < PAGE_SIZE) return;
  }
}

async function migrateDocuments(documents, send, apply, onProgress = () => {}) {
  const counts = { scanned: 0, alreadyPresent: 0, imported: 0, verified: 0 };
  for await (const document of documents) {
    counts.scanned += 1;
    const path = document.ref.path;
    if (!validDocumentPath(path)) {
      throw new Error(`Đường dẫn Firestore không tương thích với PocketBase: ${path}`);
    }
    const data = serializeValue(document.data());
    const serializedData = JSON.stringify(data);
    if (Buffer.byteLength(serializedData, "utf8") > 900_000) {
      throw new Error(`Tài liệu vượt quá giới hạn payload an toàn: ${path}`);
    }

    const current = await send({ operation: "read", path });
    if (typeof current?.exists !== "boolean") {
      throw new TypeError(`PocketBase trả kết quả đọc không hợp lệ cho tài liệu: ${path}`);
    }
    if (current.exists) {
      counts.alreadyPresent += 1;
    } else if (apply) {
      try {
        await send({
          operation: "commit",
          reads: [{ path, exists: false, version: 0 }],
          writes: [{ type: "create", path, data }]
        });
        const verification = await send({ operation: "read", path });
        if (!verification?.exists) {
          throw new Error(`PocketBase không xác nhận tài liệu sau khi ghi: ${path}`);
        }
        counts.imported += 1;
        counts.verified += 1;
      } catch (error) {
        if (Number(error?.status) !== 409) throw error;
        const raced = await send({ operation: "read", path });
        if (!raced?.exists) throw error;
        counts.alreadyPresent += 1;
      }
    } else {
      counts.imported += 1;
    }
    if (counts.scanned % 100 === 0) onProgress(counts);
  }
  onProgress(counts);
  return counts;
}

async function loadFirestore() {
  const [appModule, firestoreModule] = await Promise.all([
    import("firebase-admin/app"),
    import("firebase-admin/firestore")
  ]);
  const app = appModule.initializeApp({
    credential: appModule.cert(firebaseCredentials()),
    projectId: FIREBASE_PROJECT_ID
  });
  return {
    db: firestoreModule.getFirestore(app),
    documentIdField: firestoreModule.FieldPath.documentId()
  };
}

async function main() {
  const apply = process.argv.includes("--apply");
  if (process.argv.some((argument) => argument.startsWith("--") && argument !== "--apply")) {
    throw new Error("Tùy chọn hợp lệ duy nhất là --apply.");
  }
  const [{ default: PocketBase }, { db, documentIdField }] = await Promise.all([
    import("pocketbase"),
    loadFirestore()
  ]);
  const client = new PocketBase(process.env.POCKETBASE_URL?.trim() || DEFAULT_POCKETBASE_URL);
  client.autoCancellation(false);
  await client.collection("_superusers").authWithPassword(
    process.env.POCKETBASE_ADMIN_EMAIL,
    process.env.POCKETBASE_ADMIN_PASSWORD
  );
  const probe = await client.send(STORE_ROUTE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: { operation: "read", path: STORE_PROBE_PATH }
  });
  if (typeof probe?.exists !== "boolean") {
    throw new Error("PocketBase document-store hook chưa sẵn sàng.");
  }

  const collections = await db.listCollections();
  const mode = apply ? "ghi các tài liệu còn thiếu" : "dry-run, không ghi dữ liệu";
  console.log(`Bắt đầu di chuyển Firestore → PocketBase (${mode}).`);
  const totals = { scanned: 0, alreadyPresent: 0, imported: 0, verified: 0 };
  for (const collection of collections) {
    const counts = await migrateDocuments(
      walkCollection(collection, documentIdField),
      (payload) => client.send(STORE_ROUTE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload
      }),
      apply,
      (progress) => {
        if (progress.scanned && progress.scanned % 100 === 0) {
          console.log(`Đã kiểm tra ${progress.scanned} tài liệu trong collection ${collection.id}.`);
        }
      }
    );
    for (const key of Object.keys(totals)) totals[key] += counts[key];
  }
  console.log(`Tổng kết: đã quét ${totals.scanned}, đã có ở PocketBase ${totals.alreadyPresent}, ${apply ? "đã nhập" : "sẽ nhập"} ${totals.imported}, xác minh ghi mới ${totals.verified}.`);
  if (!apply) console.log("Chạy lại với --apply để chép các tài liệu còn thiếu. Tài liệu đã có ở PocketBase luôn được giữ nguyên.");
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Di chuyển Firestore sang PocketBase thất bại:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { migrateDocuments, serializeValue, validDocumentPath };
