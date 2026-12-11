const assert = require("node:assert/strict");
const { test } = require("node:test");
const { consumeAiRateLimit, consumeRateLimit } = require("../api/rate-limit");

function createDatabase() {
  const records = new Map();
  return {
    records,
    collection(name) {
      return {
        doc(id) {
          return { id: `${name}/${id}` };
        }
      };
    },
    async runTransaction(callback) {
      const updates = new Map();
      const result = await callback({
        get: async (reference) => ({
          exists: records.has(reference.id),
          data: () => records.get(reference.id)
        }),
        set: (reference, value) => updates.set(reference.id, value)
      });
      updates.forEach((value, key) => records.set(key, value));
      return result;
    }
  };
}

test("enforces per-user, per-action limits and resets after the window", async () => {
  const db = createDatabase();

  assert.equal(await consumeRateLimit(db, "user-a", "feedback", 2, 60_000, 100_000), true);
  assert.equal(await consumeRateLimit(db, "user-a", "feedback", 2, 60_000, 100_001), true);
  assert.equal(await consumeRateLimit(db, "user-a", "feedback", 2, 60_000, 100_002), false);
  assert.equal(await consumeRateLimit(db, "user-a", "speaking", 2, 60_000, 100_002), true);
  assert.equal(await consumeRateLimit(db, "user-b", "feedback", 2, 60_000, 100_002), true);
  assert.equal(await consumeRateLimit(db, "user-a", "feedback", 2, 60_000, 160_001), true);
});

test("enforces a shared AI request limit per client IP across accounts and actions", async () => {
  const db = createDatabase();
  const request = { headers: { "x-forwarded-for": "203.0.113.8" } };

  assert.equal(await consumeAiRateLimit(db, request, "user-a", "feedback", 5, 60_000, 2, 100_000), true);
  assert.equal(await consumeAiRateLimit(db, request, "user-b", "speaking", 5, 60_000, 2, 100_001), true);
  assert.equal(await consumeAiRateLimit(db, request, "user-c", "feedback", 5, 60_000, 2, 100_002), false);
  assert.equal(await consumeAiRateLimit(db, { headers: { "x-real-ip": "203.0.113.9" } },
    "user-c", "feedback", 5, 60_000, 2, 100_003), true);
});
