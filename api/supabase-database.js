const { request, rpc } = require("./supabase");

const COLLECTION = "study_documents";
const SERVER_TIMESTAMP = "__studymapServerTimestamp";
const DOCUMENT_ID = "__name__";
const PAGE_SIZE = 1000;
const MAX_PAGES = 10;
const MAX_TRANSACTION_ATTEMPTS = 5;

function validPath(path) {
  return typeof path === "string"
    && path.length <= 900
    && path.split("/").length % 2 === 0
    && path.split("/").every((segment) => /^[A-Za-z0-9_-]{1,200}$/.test(segment));
}

function timestamp(value) {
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
      return timestamp(value);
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
    throw new TypeError("Supabase document id is invalid.");
  }
  const path = `${collectionPath}/${String(id)}`;
  if (!validPath(path)) throw new TypeError("Supabase document path is invalid.");
  return path;
}

function queryString(values) {
  return new URLSearchParams(values).toString();
}

async function readDocument(path) {
  const query = queryString({
    path: `eq.${path}`,
    select: "path,data,version,updated_at",
    limit: "1"
  });
  const rows = await request(`${COLLECTION}?${query}`);
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function readCollection(collectionPath) {
  const items = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const query = queryString({
      collection_path: `eq.${collectionPath}`,
      select: "path,data,version,updated_at",
      order: "path.asc",
      offset: String(page * PAGE_SIZE),
      limit: String(PAGE_SIZE)
    });
    const rows = await request(`${COLLECTION}?${query}`);
    if (!Array.isArray(rows)) throw new TypeError("Supabase document query returned an invalid response.");
    items.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return items;
}

async function commit(reads, writes) {
  const result = await rpc("studymap_commit_documents", {
    p_reads: reads,
    p_writes: writes.map((write) => ({
      ...write,
      ...(write.data === undefined ? {} : { data: serialize(write.data) })
    }))
  }, { timeoutMs: 8000 });
  if (result?.conflict) {
    throw Object.assign(new Error("Supabase document transaction conflict."), { status: 409 });
  }
}

class DocumentSnapshot {
  constructor(reference, row) {
    this.ref = reference;
    this.id = reference.id;
    this.exists = Boolean(row);
    this._version = Number(row?.version) || 0;
    const updatedAt = row?.updated_at ? new Date(row.updated_at) : new Date(0);
    this.updateTime = {
      seconds: Math.floor(updatedAt.getTime() / 1000),
      nanoseconds: (updatedAt.getTime() % 1000) * 1_000_000
    };
    this._data = this.exists ? hydrate(row.data || {}) : undefined;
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
    this.id = path.split("/").at(-1);
  }

  collection(name) {
    return new CollectionReference(this.database, `${this.path}/${name}`);
  }

  async get() {
    return new DocumentSnapshot(this, await readDocument(this.path));
  }

  async set(data, options = {}) {
    await commit([], [{ type: "set", path: this.path, data: serialize(data), merge: Boolean(options.merge) }]);
  }

  async create(data) {
    await commit([], [{ type: "create", path: this.path, data: serialize(data) }]);
  }

  async delete() {
    await commit([], [{ type: "delete", path: this.path }]);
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

  get() {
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
      throw new TypeError(`Supabase adapter does not support query operator ${operator}.`);
    }
    return new Query(this.database, this.path, [...this.filters, { field, operator, value }], this.orders, this.maxResults, this.cursor);
  }

  orderBy(field, direction = "asc") {
    if (!["asc", "desc"].includes(direction)) throw new TypeError("Query order must be asc or desc.");
    return new Query(this.database, this.path, this.filters, [...this.orders, { field, direction }], this.maxResults, this.cursor);
  }

  limit(count) {
    if (!Number.isInteger(count) || count < 0) throw new TypeError("Query limit must be a non-negative integer.");
    return new Query(this.database, this.path, this.filters, this.orders, count, this.cursor);
  }

  startAfter(snapshot) {
    if (!snapshot || typeof snapshot.id !== "string") throw new TypeError("Query cursor must be a document snapshot.");
    return new Query(this.database, this.path, this.filters, this.orders, this.maxResults, snapshot);
  }

  async get() {
    let rows = await readCollection(this.path);
    let docs = rows.map((row) => {
      const reference = new DocumentReference(this.database, row.path);
      return new DocumentSnapshot(reference, row);
    });
    for (const filter of this.filters) {
      docs = docs.filter((doc) => {
        const actual = filter.field === DOCUMENT_ID
          ? doc.id
          : filter.field.split(".").reduce((value, key) => value?.[key], doc.data());
        return filter.operator === "=="
          ? actual === filter.value
          : Array.isArray(filter.value) && filter.value.includes(actual);
      });
    }
    const compare = (left, right) => {
      for (const order of this.orders) {
        const a = order.field === DOCUMENT_ID ? left.id : order.field.split(".").reduce((value, key) => value?.[key], left.data());
        const b = order.field === DOCUMENT_ID ? right.id : order.field.split(".").reduce((value, key) => value?.[key], right.data());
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
      docs = cursorIndex >= 0
        ? docs.slice(cursorIndex + 1)
        : docs.filter((doc) => compare(doc, this.cursor) > 0);
    }
    if (this.maxResults !== null) docs = docs.slice(0, this.maxResults);
    return new QuerySnapshot(docs);
  }
}

class SupabaseTransaction {
  constructor(database) {
    this.database = database;
    this.reads = new Map();
    this.writes = [];
  }

  async get(reference) {
    const snapshot = await reference.get();
    this.reads.set(reference.path, { path: reference.path, exists: snapshot.exists, version: snapshot._version });
    return snapshot;
  }

  set(reference, data, options = {}) {
    this.writes.push({ type: "set", path: reference.path, data: serialize(data), merge: Boolean(options.merge) });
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

class SupabaseDatabase {
  collection(name) {
    return new CollectionReference(this, name);
  }

  getAll(...references) {
    return Promise.all(references.map((reference) => reference.get()));
  }

  async runTransaction(callback) {
    for (let attempt = 0; attempt < MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
      const transaction = new SupabaseTransaction(this);
      const result = await callback(transaction);
      if (!transaction.writes.length) return result;
      try {
        await commit([...transaction.reads.values()], transaction.writes);
        return result;
      } catch (error) {
        if (error?.status !== 409 || attempt === MAX_TRANSACTION_ATTEMPTS - 1) throw error;
      }
    }
    throw new Error("Supabase transaction retry limit exceeded.");
  }
}

function createSupabaseDatabase() {
  return new SupabaseDatabase();
}

function serverTimestamp() {
  return { [SERVER_TIMESTAMP]: true };
}

function documentId() {
  return DOCUMENT_ID;
}

module.exports = { createSupabaseDatabase, documentId, serverTimestamp };