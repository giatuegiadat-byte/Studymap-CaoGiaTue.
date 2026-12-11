const ANSWER_EVENT_ID = /^answer-(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[0-9]+-[0-9]+(?:\.[0-9]+)?)$/i;
const LESSON_EVENT_ID = /^streak-(\d{4}-\d{2}-\d{2})$/;
const ANSWER_REWARD_MILESTONES = new Map([
  [5, 5],
  [10, 8],
  [20, 12],
  [30, 15]
]);

function isValidRewardEventId(kind, eventId) {
  if (typeof eventId !== "string" || eventId.length > 120) return false;
  if (kind === "answer") return ANSWER_EVENT_ID.test(eventId);
  if (kind !== "lesson") return false;

  const match = LESSON_EVENT_ID.exec(eventId);
  if (!match) return false;
  const date = new Date(`${match[1]}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === match[1];
}

function answerMilestoneBonus(completedAnswers) {
  return ANSWER_REWARD_MILESTONES.get(completedAnswers) || 0;
}

function lessonStreakBonus(streakDays) {
  return new Map([[3, 5], [7, 10], [14, 20], [30, 40], [60, 80]]).get(streakDays) || 1;
}

module.exports = { isValidRewardEventId, answerMilestoneBonus, lessonStreakBonus };
