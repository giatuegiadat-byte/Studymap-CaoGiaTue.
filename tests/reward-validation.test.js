const assert = require("node:assert/strict");
const { test } = require("node:test");
const { isValidRewardEventId } = require("../api/reward-validation");

test("accepts generated answer and lesson reward event identifiers", () => {
  assert.equal(isValidRewardEventId("answer", "answer-12345678-1234-4234-8234-123456789abc"), true);
  assert.equal(isValidRewardEventId("answer", "answer-1765483200000-0.123456"), true);
  assert.equal(isValidRewardEventId("lesson", "streak-2026-12-11"), true);
});

test("rejects malformed, oversized, invalid-date, and mismatched reward event identifiers", () => {
  assert.equal(isValidRewardEventId("answer", "answer-arbitrary"), false);
  assert.equal(isValidRewardEventId("answer", "streak-2026-12-11"), false);
  assert.equal(isValidRewardEventId("lesson", "streak-2026-02-30"), false);
  assert.equal(isValidRewardEventId("lesson", "answer-12345678-1234-4234-8234-123456789abc"), false);
  assert.equal(isValidRewardEventId("lesson", `streak-${"1".repeat(121)}`), false);
  assert.equal(isValidRewardEventId("unknown", "event-123"), false);
});
