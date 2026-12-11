const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  answerMilestoneBonus,
  isValidRewardEventId,
  lessonStreakBonus
} = require("../api/reward-validation");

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

test("awards the existing answer milestone bonuses exactly once at each threshold", () => {
  assert.equal(answerMilestoneBonus(4), 0);
  assert.equal(answerMilestoneBonus(5), 5);
  assert.equal(answerMilestoneBonus(10), 8);
  assert.equal(answerMilestoneBonus(20), 12);
  assert.equal(answerMilestoneBonus(30), 15);
  assert.equal(answerMilestoneBonus(31), 0);
});

test("preserves the existing daily lesson streak rewards", () => {
  assert.equal(lessonStreakBonus(1), 1);
  assert.equal(lessonStreakBonus(2), 1);
  assert.equal(lessonStreakBonus(3), 5);
  assert.equal(lessonStreakBonus(7), 10);
  assert.equal(lessonStreakBonus(14), 20);
  assert.equal(lessonStreakBonus(30), 40);
  assert.equal(lessonStreakBonus(60), 80);
});
