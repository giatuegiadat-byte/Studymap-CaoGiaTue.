const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  migrateDocuments,
  serializeValue,
  validDocumentPath
} = require("../scripts/migrate-firestore-to-pocketbase");

function document(path, data) {
  return { ref: { path }, data: () => data };
}

test("validates document paths accepted by the PocketBase store hook", () => {
  assert.equal(validDocumentPath("studyFeedback/feedback-id"), true);
  assert.equal(validDocumentPath("studyWeeklyLeaderboards/2026-12-07_all/entries/user-id"), true);
  assert.equal(validDocumentPath("studyFeedback/bad.id"), false);
  assert.equal(validDocumentPath("studyFeedback"), false);
});

test("serializes Firestore timestamps and rejects unsupported value types", () => {
  const timestamp = { toDate: () => new Date("2026-12-13T00:00:00.000Z") };
  assert.deepEqual(serializeValue({
    createdAt: timestamp,
    nested: { count: 1, ignored: undefined },
    list: [undefined, false]
  }), {
    createdAt: "2026-12-13T00:00:00.000Z",
    nested: { count: 1 },
    list: [null, false]
  });
  assert.throws(() => serializeValue(new Map()), /chưa được hỗ trợ/);
});

test("dry-run counts missing documents without writing", async () => {
  const operations = [];
  const counts = await migrateDocuments(
    [document("studyFeedback/new", { text: "hello" })],
    async (payload) => {
      operations.push(payload);
      return { exists: false };
    },
    false
  );

  assert.deepEqual(counts, { scanned: 1, alreadyPresent: 0, imported: 1, verified: 0 });
  assert.deepEqual(operations.map((operation) => operation.operation), ["read"]);
});

test("apply imports missing documents and preserves documents already in PocketBase", async () => {
  const database = new Map([["studyFeedback/existing", { text: "PocketBase is newer" }]]);
  const operations = [];
  const send = async (payload) => {
    operations.push(payload);
    if (payload.operation === "read") {
      const data = database.get(payload.path);
      return { exists: Boolean(data), version: data ? 1 : 0, data: data || null };
    }
    for (const write of payload.writes) {
      if (database.has(write.path)) {
        throw Object.assign(new Error("conflict"), { status: 409 });
      }
      database.set(write.path, write.data);
    }
    return { committed: true };
  };

  const counts = await migrateDocuments([
    document("studyFeedback/existing", { text: "stale Firestore value" }),
    document("studyFeedback/new", { text: "new data" })
  ], send, true);

  assert.deepEqual(counts, { scanned: 2, alreadyPresent: 1, imported: 1, verified: 1 });
  assert.deepEqual(database.get("studyFeedback/existing"), { text: "PocketBase is newer" });
  assert.deepEqual(database.get("studyFeedback/new"), { text: "new data" });
});
