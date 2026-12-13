const DEFAULT_URL = "https://222.255.180.168.sslip.io";
const STORE_ROUTE = "/api/studymap/store";
const SERVER_TIMESTAMP = "__studymapServerTimestamp";
const DOCUMENT_ID = "__name__";
const MAX_TRANSACTION_ATTEMPTS = 5;

let adminClientPromise;

function getPocketBaseUrl() {
  return process.env.POCKETBASE_URL?.trim() || DEFAULT_URL;
}

async function adminClient() {
  if (!process.env.POCKETBASE_ADMIN_EMAIL || !process.env.POCKETBASE_ADMIN_PASSWORD) {
    throw Object.assign(
      new Error("Thiếu POCKETBASE_ADMIN_EMAIL hoặc POCKETBASE_ADMIN_PASSWORD trên Vercel."),
      { status: 0, code: "CONFIGURATION" }
    );
  }
  if (!adminClientPromise) {
    adminClientPromise = import("pocketbase")
      .then(({ default: PocketBase }) => {
        const client = new PocketBase(getPocketBaseUrl());
        client.autoCancellation(false);
        return client.collection("_superusers")
          .authWithPassword(
            process.env.POCKETBASE_ADMIN_EMAIL,
            process.env.POCKETBASE_ADMIN_PASSWORD
          )
          .then(() => client);
      })
      .catch((error) => {
        adminClientPromise = undefined;
        if (error?.status === 400) error.status = 503;
        throw error;
      });
  }
  return adminClientPromise;
}

async function send(payload) {
  const client = await adminClient();
  try {
    return await client.send(STORE_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload
    });
  } catch (error) {
    const status = Number(error?.status);
    const causeCode = error?.originalError?.cause?.code || error?.cause?.code;
    if (payload.operation === "commit" && (status === 0 || status === 408)) {
      error.ambiguousWrite = !["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN"].includes(causeCode);
    }
    throw error;
  }
}

function toTimestamp(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return {
    toDate: () => new Date(date),
    toMillis: () => date.getTime(),
    seconds: Math.floor(date.getTime() / 1000),
    nanoseconds: (date.getTime() % 1000) * 1_000_000
  };
}

function hydrate(value) {
  if (Array.isArray(value)) return value.map(hydrate);
  if (!value || typeof value !== "object") {
    if (typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value)) {
      return toTimestamp(value);
    }
    return value;
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, hydrate(item)]));
}

function serialize(value) {
  if (value === undefined) return undefined;
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialize);
  if (Object.hasOwn(value, SERVER_TIMESTAMP)) return { [SERVER_TIMESTAMP]: true };
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  return Object.fromEntries(Object.entries(value)
    .filter(([, item]) => item !== undefined)
    .map(([key, item]) => [key, serialize(item)]));
}

function documentPath(collectionPath, id) {
  if (id === undefined || id === null || String(id).includes("/")) {
    throw new TypeError("PocketBase document id is invalid.");
  }
  return `${collectionPath}/${String(id)}`;
}

class DocumentSnapshot {
  constructor(reference, result) {
    this.ref = reference;
    this.id = reference.id;
    this.exists = Boolean(result?.exists);
    this._version = Number(result?.version) || 0;
    this.updateTime = {
      seconds: this._version,
      nanoseconds: 0
    };
    this._data = this.exists ? hydrate(result.data || {}) : undefined;
  }

  data() {
    return this._data;
  }
}

class QuerySnapshot {
  constructor(docs) {
    this.docs = docs;
    this.size = docs.length;
    this.empty = docs.length === 0;
  }
}

class DocumentReference {
  constructor(database, path) {
    this.database = database;
    this.path = path;
    const segments = path.split("/");
    this.id = segments[segments.length - 1];
  }

  collection(name) {
    return new CollectionReference(this.database, `${this.path}/${name}`);
  }

  async get() {
    const result = await send({ operation: "read", path: this.path });
    return new DocumentSnapshot(this, result);
  }

  async set(data, options = {}) {
    await send({
      operation: "commit",
      reads: [],
      writes: [{
        type: "set",
        path: this.path,
        data: serialize(data),
        merge: Boolean(options.merge)
      }]
    });
  }

  async create(data) {
    await send({
      operation: "commit",
      reads: [],
      writes: [{ type: "create", path: this.path, data: serialize(data) }]
    });
  }

  async delete() {
    await send({
      operation: "commit",
      reads: [],
      writes: [{ type: "delete", path: this.path }]
    });
  }
}

class CollectionReference {
  constructor(database, path) {
    this.database = database;
    this.path = path;
  }

  doc(id) {
    return new DocumentReference(this.database, documentPath(this.path, id));
  }

  where(field, operator, value) {
    return new Query(this.database, this.path).where(field, operator, value);
  }

  orderBy(field, direction) {
    return new Query(this.database, this.path).orderBy(field, direction);
  }

  limit(count) {
    return new Query(this.database, this.path).limit(count);
  }

  async get() {
    return new Query(this.database, this.path).get();
  }
}

class Query {
  constructor(database, path, filters = [], orders = [], maxResults = null, cursor = null) {
    this.database = database;
    this.path = path;
    this.filters = filters;
    this.orders = orders;
    this.maxResults = maxResults;
    this.cursor = cursor;
  }

  where(field, operator, value) {
    if (!["==", "in"].includes(operator)) {
      throw new TypeError(`PocketBase adapter does not support query operator ${operator}.`);
    }
    return new Query(this.database, this.path, [...this.filters, { field, operator, value }], this.orders, this.maxResults, this.cursor);
  }

  orderBy(field, direction = "asc") {
    if (!["asc", "desc"].includes(direction)) {
      throw new TypeError("Query order must be asc or desc.");
    }
    return new Query(this.database, this.path, this.filters, [...this.orders, { field, direction }], this.maxResults, this.cursor);
  }

  limit(count) {
    if (!Number.isInteger(count) || count < 0) throw new TypeError("Query limit must be a non-negative integer.");
    return new Query(this.database, this.path, this.filters, this.orders, count, this.cursor);
  }

  startAfter(snapshot) {
    if (!(snapshot instanceof DocumentSnapshot)) throw new TypeError("Query cursor must be a document snapshot.");
    return new Query(this.database, this.path, this.filters, this.orders, this.maxResults, snapshot);
  }

  async get() {
    const result = await send({ operation: "query", collectionPath: this.path });
    let docs = (result.items || []).map((item) => {
      const ref = new DocumentReference(this.database, item.path);
      return new DocumentSnapshot(ref, item);
    });

    for (const filter of this.filters) {
      docs = docs.filter((doc) => {
        const actual = filter.field === DOCUMENT_ID ? doc.id : filter.field.split(".").reduce((v, key) => v?.[key], doc.data());
        return filter.operator === "=="
          ? actual === filter.value
          : Array.isArray(filter.value) && filter.value.includes(actual);
      });
    }

    const compare = (left, right) => {
      for (const order of this.orders) {
        const a = order.field === DOCUMENT_ID ? left.id : order.field.split(".").reduce((v, key) => v?.[key], left.data());
        const b = order.field === DOCUMENT_ID ? right.id : order.field.split(".").reduce((v, key) => v?.[key], right.data());
        const av = typeof a?.toMillis === "function" ? a.toMillis() : a;
        const bv = typeof b?.toMillis === "function" ? b.toMillis() : b;
        if (av === bv) continue;
        const result = av === undefined || av === null ? -1
          : bv === undefined || bv === null ? 1
            : av < bv ? -1 : 1;
        return order.direction === "desc" ? -result : result;
      }
      return left.id.localeCompare(right.id);
    };
    docs.sort(compare);

    if (this.cursor) {
      const cursorIndex = docs.findIndex((doc) => doc.id === this.cursor.id);
      if (cursorIndex >= 0) docs = docs.slice(cursorIndex + 1);
      else docs = docs.filter((doc) => compare(doc, this.cursor) > 0);
    }
    if (this.maxResults !== null) docs = docs.slice(0, this.maxResults);
    return new QuerySnapshot(docs);
  }
}

class PocketBaseTransaction {
  constructor(database) {
    this.database = database;
    this.reads = new Map();
    this.writes = [];
  }

  async get(reference) {
    const snapshot = await reference.get();
    this.reads.set(reference.path, {
      exists: snapshot.exists,
      version: snapshot._version
    });
    return snapshot;
  }

  set(reference, data, options = {}) {
    this.writes.push({
      type: "set",
      path: reference.path,
      data: serialize(data),
      merge: Boolean(options.merge)
    });
    return this;
  }

  create(reference, data) {
    this.writes.push({ type: "create", path: reference.path, data: serialize(data) });
    return this;
  }

  delete(reference) {
    this.writes.push({ type: "delete", path: reference.path });
    return this;
  }
}

class PocketBaseDatabase {
  collection(name) {
    return new CollectionReference(this, name);
  }

  async getAll(...references) {
    return Promise.all(references.map((reference) => reference.get()));
  }

  async runTransaction(callback) {
    for (let attempt = 0; attempt < MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      const transaction = new PocketBaseTransaction(this);
      const result = await callback(transaction);
      if (!transaction.writes.length) return result;
      try {
        await send({
          operation: "commit",
          reads: [...transaction.reads.entries()].map(([path, value]) => ({ path, ...value })),
          writes: transaction.writes
        });
        return result;
      } catch (error) {
        if (error?.status !== 409 || attempt === MAX_TRANSACTION_ATTEMPTS - 1) throw error;
      }
    }
    throw new Error("PocketBase transaction retry limit exceeded.");
  }
}

function createPocketBaseDatabase() {
  return new PocketBaseDatabase();
}

function serverTimestamp() {
  return { [SERVER_TIMESTAMP]: true };
}

function documentId() {
  return DOCUMENT_ID;
}

module.exports = {
  createPocketBaseDatabase,
  documentId,
  getPocketBaseUrl,
  serverTimestamp
};
