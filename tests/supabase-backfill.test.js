const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  serializeFirestoreValue,
  firestoreRevision
} = require("../scripts/backfill-supabase-accounts");

test("serializes Firestore timestamps and nested JSON values", () => {
  const timestamp = {
    toDate: () => new Date("2026-12-12T00:00:00.000Z")
  };

  assert.deepEqual(serializeFirestoreValue({
    updatedAt: timestamp,
    nested: { count: 2, omitted: undefined },
    list: [undefined, false]
  }), {
    updatedAt: "2026-12-12T00:00:00.000Z",
    nested: { count: 2 },
    list: [null, false]
  });
});

test("converts Firestore update times to ordered bigint-safe revisions", () => {
  assert.equal(firestoreRevision({
    updateTime: { seconds: 1_786_500_000, nanoseconds: 123_456_789 }
  }), "1786500000123456789");
  assert.equal(firestoreRevision({}), "0");
});

test("rejects unsupported Firestore value types rather than silently corrupting state", () => {
  assert.throws(
    () => serializeFirestoreValue({ value: new Map([["key", "value"]]) }),
    /chưa được hỗ trợ/
  );
});
