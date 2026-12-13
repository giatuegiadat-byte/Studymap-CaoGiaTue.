const { request: supabaseRequest } = require("../api/supabase");
const {
  serializeFirestoreValue,
  firestoreRevision
} = require("../api/_account-snapshot");

const FIREBASE_PROJECT_ID = "studymap-caogiatue-160413";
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
    throw new Error("Service account không phải JSON hợp lệ.", { cause: error });
  }
  if (credentials?.project_id !== FIREBASE_PROJECT_ID
    || typeof credentials.private_key !== "string"
    || typeof credentials.client_email !== "string") {
    throw new Error(`Service account phải thuộc Firebase project ${FIREBASE_PROJECT_ID}.`);
  }
  credentials = {
    ...credentials,
    private_key: credentials.private_key.replace(/\\n/g, "\n").trim()
  };
  if (!credentials.private_key.startsWith("-----BEGIN PRIVATE KEY-----")
    && !credentials.private_key.startsWith("-----BEGIN RSA PRIVATE KEY-----")) {
    throw new Error("private_key không đúng định dạng PEM.");
  }
  return credentials;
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

async function backfillCollection(db, documentIdField, collectionName, tableName, dryRun) {
  let cursor = null;
  let total = 0;
  do {
    let query = db.collection(collectionName)
      .orderBy(documentIdField)
      .limit(PAGE_SIZE);
    if (cursor) query = query.startAfter(cursor);
    const snapshot = await query.get();
    if (snapshot.empty) break;
    cursor = snapshot.docs[snapshot.docs.length - 1];
    const rows = snapshot.docs.map((document) => ({
      firebase_uid: document.id,
      [tableName === "study_profiles" ? "profile" : "farm"]:
        serializeFirestoreValue(document.data()),
      revision: 0,
      source_revision: firestoreRevision(document)
    }));

    if (!dryRun) {
      await supabaseRequest(`${tableName}?on_conflict=firebase_uid`, {
        method: "POST",
        prefer: "resolution=ignore-duplicates,return=minimal",
        body: rows,
        timeoutMs: 8000
      });
    }
    total += rows.length;
  } while (cursor);
  return total;
}

async function main() {
  const apply = process.argv.includes("--apply");
  if (process.argv.some((argument) => argument.startsWith("--") && argument !== "--apply")) {
    throw new Error("Tùy chọn hợp lệ duy nhất là --apply.");
  }
  if (apply && (!process.env.SUPABASE_URL || !(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY))) {
    throw new Error("Thiếu SUPABASE_URL hoặc khóa bí mật Supabase trên máy chạy backfill.");
  }
  const { db, documentIdField } = await loadFirestore();

  const mode = apply ? "ghi dữ liệu" : "dry-run, không ghi dữ liệu";
  console.log(`Bắt đầu backfill ${mode}.`);
  const profiles = await backfillCollection(
    db, documentIdField, "studyProfiles", "study_profiles", !apply
  );
  const farms = await backfillCollection(
    db, documentIdField, "studyFarms", "study_farms", !apply
  );
  console.log(`Đã đọc ${profiles} hồ sơ và ${farms} nông trại${apply ? " từ Firestore sang Supabase." : "; chưa ghi lên Supabase."}`);
  if (!apply) console.log("Chạy lại với --apply để ghi. Bản ghi Supabase đã tồn tại sẽ được giữ nguyên.");
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Backfill tài khoản thất bại:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { serializeFirestoreValue, firestoreRevision };
