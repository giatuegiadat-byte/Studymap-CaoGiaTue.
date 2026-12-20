const assert = require("node:assert/strict");
const { test } = require("node:test");
const { advanceLearningStreak } = require("../streak-state");

function addDays(day, offset) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

test("one shield preserves the streak and records the protected day", () => {
  const state = {
    streak: 5,
    longest: 5,
    shields: 1,
    lastDate: "2026-12-18",
    history: ["2026-12-18"],
    shieldedDays: []
  };

  const result = advanceLearningStreak(state, "2026-12-20", addDays);

  assert.deepEqual(result, {
    changed: true,
    shieldUsed: true,
    shieldedDay: "2026-12-19"
  });
  assert.equal(state.streak, 6);
  assert.equal(state.shields, 0);
  assert.deepEqual(state.history, ["2026-12-18", "2026-12-20"]);
  assert.deepEqual(state.shieldedDays, ["2026-12-19"]);
});

test("a missing day without a shield restarts the streak", () => {
  const state = { streak: 5, longest: 5, shields: 0, lastDate: "2026-12-18" };

  advanceLearningStreak(state, "2026-12-20", addDays);

  assert.equal(state.streak, 1);
  assert.equal(state.longest, 5);
  assert.deepEqual(state.shieldedDays, []);
});

test("reprocessing the same day neither spends another shield nor changes history", () => {
  const state = {
    streak: 6,
    longest: 6,
    shields: 1,
    lastDate: "2026-12-20",
    history: ["2026-12-18", "2026-12-20"],
    shieldedDays: ["2026-12-19"]
  };

  const result = advanceLearningStreak(state, "2026-12-20", addDays);

  assert.deepEqual(result, { changed: false, shieldUsed: false });
  assert.equal(state.streak, 6);
  assert.equal(state.shields, 1);
  assert.deepEqual(state.shieldedDays, ["2026-12-19"]);
});
