const crypto = require("node:crypto");

const ANSWER_REWARD_MILESTONES = new Map([
  [5, 5],
  [10, 8],
  [20, 12],
  [30, 15]
]);

function answerMilestoneBonus(completedAnswers) {
  return ANSWER_REWARD_MILESTONES.get(completedAnswers) || 0;
}

function lessonStreakBonus(streakDays) {
  return new Map([[3, 5], [7, 10], [14, 20], [30, 40], [60, 80]]).get(streakDays) || 1;
}

function answerClaimId(uid, day, questionId, attemptId) {
  return crypto.createHash("sha256")
    .update(JSON.stringify([uid, day, questionId, attemptId]))
    .digest("hex");
}

module.exports = { answerMilestoneBonus, answerClaimId, lessonStreakBonus };
