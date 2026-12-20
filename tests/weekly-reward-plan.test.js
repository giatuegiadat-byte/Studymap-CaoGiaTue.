const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/study");

test("weekly board rolls over at Monday 00:00 UTC and starts a fresh week key", () => {
  const beforeCutoff = new Date("2026-12-20T23:59:59.999Z");
  const atCutoff = new Date("2026-12-21T00:00:00.000Z");
  assert.equal(handler.weekKey(beforeCutoff), "2026-12-14");
  assert.equal(handler.weekKey(atCutoff), "2026-12-21");
  assert.equal(handler.priorWeekKey(handler.weekKey(atCutoff)), "2026-12-14");
});

test("weekly reward plans give all top three valuable seeds and keep first place VIP", () => {
  const { seeds } = require("../farm-catalog");
  const rarityRank = { common: 1, uncommon: 2, rare: 3, legendary: 4, mythical: 5, divine: 6, prismatic: 7, transcendent: 8 };
  for (let weekIndex = 0; weekIndex < 4; weekIndex += 1) {
    const weekDate = new Date(Date.UTC(2026, 11, 14 + weekIndex * 7));
    const week = weekDate.toISOString().slice(0, 10);
    const first = handler.weeklyRewardForRank(week, 1);
    const second = handler.weeklyRewardForRank(week, 2);
    const third = handler.weeklyRewardForRank(week, 3);

    assert.ok(seeds.some(({ id }) => id === first.seed));
    assert.equal(first.egg, "transcendent-egg");
    assert.ok(seeds.some(({ id }) => id === second.seed));
    assert.ok(second.egg);
    assert.ok(seeds.some(({ id }) => id === third.seed));
    assert.equal(third.egg, "");
    assert.ok(rarityRank[seeds.find(({ id }) => id === first.seed).rarity] > rarityRank[seeds.find(({ id }) => id === second.seed).rarity]);
    assert.ok(rarityRank[seeds.find(({ id }) => id === second.seed).rarity] > rarityRank[seeds.find(({ id }) => id === third.seed).rarity]);
    assert.notEqual(first.egg, second.egg);
    assert.equal(handler.weeklyRewardForRank(week, 4), null);
  }
});
