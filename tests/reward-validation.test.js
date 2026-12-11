const assert = require("node:assert/strict");
const { test } = require("node:test");
const { answerMilestoneBonus, answerClaimId, lessonStreakBonus } = require("../api/reward-validation");

test("awards the existing answer milestone bonuses exactly once at each threshold", () => {
  assert.equal(answerMilestoneBonus(4), 0);
  assert.equal(answerMilestoneBonus(5), 5);
  assert.equal(answerMilestoneBonus(10), 8);
  assert.equal(answerMilestoneBonus(20), 12);
  assert.equal(answerMilestoneBonus(30), 15);
  assert.equal(answerMilestoneBonus(31), 0);
  assert.equal(answerMilestoneBonus(40), 0);
  assert.equal(answerMilestoneBonus(100), 0);
});

test("deduplicates request retries but rewards new attempts on the same question", () => {
  const firstAttempt = answerClaimId("user-1", "2026-12-11", "bank:question-1", "attempt-000000000001");
  const retry = answerClaimId("user-1", "2026-12-11", "bank:question-1", "attempt-000000000001");
  const repeatedAnswer = answerClaimId("user-1", "2026-12-11", "bank:question-1", "attempt-000000000002");

  assert.equal(firstAttempt, retry);
  assert.notEqual(firstAttempt, repeatedAnswer);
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
