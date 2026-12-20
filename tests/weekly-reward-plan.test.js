const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/study");

function createDatabase(initialDocuments = {}) {
  const documents = new Map(Object.entries(initialDocuments));
  const snapshot = (path) => {
    const value = documents.get(path);
    return {
      id: path.split("/").pop(),
      exists: value !== undefined,
      data: () => value === undefined ? undefined : structuredClone(value)
    };
  };
  const reference = (path) => ({
    path,
    get: async () => snapshot(path),
    collection(name) {
      const collectionPath = `${path}/${name}`;
      const query = {
        orderBy() { return this; },
        limit() { return this; },
        async get() {
          const docs = [...documents.keys()]
            .filter((documentPath) => documentPath.startsWith(`${collectionPath}/`))
            .map(snapshot);
          return { docs, empty: docs.length === 0, size: docs.length };
        }
      };
      return query;
    }
  });
  return {
    documents,
    collection(name) {
      return { doc: (id) => reference(`${name}/${id}`) };
    },
    async runTransaction(callback) {
      const writes = [];
      const result = await callback({
        async get(ref) {
          return snapshot(ref.path);
        },
        set(ref, data, options = {}) {
          writes.push({ type: "set", ref, data, merge: options.merge });
        },
        create(ref, data) {
          assert.equal(documents.has(ref.path), false, "claim transaction must not create an existing document");
          writes.push({ type: "create", ref, data });
        }
      });
      for (const write of writes) {
        const existing = documents.get(write.ref.path);
        documents.set(write.ref.path, write.merge && existing
          ? { ...existing, ...structuredClone(write.data) }
          : structuredClone(write.data));
      }
      return result;
    }
  };
}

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

test("claim transaction grants and persists the actual first-, second-, and third-place rewards once", async () => {
  const week = "2026-12-07";
  for (const rank of [1, 2, 3]) {
    const uid = `rank-${rank}`;
    const grade = "6";
    const profile = { uid, grade, owned: ["default"] };
    const db = createDatabase({
      [`studyProfiles/${uid}`]: profile
    });
    const rankReward = handler.weeklyRewardForRank(week, rank);
    const claimReward = () => handler.grantWeeklyReward(db, {
      uid,
      grade,
      rank,
      week,
      profile,
      rankReward,
      points: 100 - rank,
      serverTimestamp: () => "test-time"
    });

    const first = await claimReward();
    const farm = db.documents.get(`studyFarms/${uid}`);
    const claim = db.documents.get(`studyWeeklySeedClaims/${week}_${grade}_${uid}`);
    assert.equal(first.farm.seeds[rankReward.seed], 1, `rank ${rank} receives its listed seed`);
    assert.equal(farm.seeds[rankReward.seed], 1, `rank ${rank} seed is persisted`);
    assert.equal(farm.eggs[rankReward.egg] || 0, rankReward.egg ? 1 : 0, `rank ${rank} egg is persisted`);
    assert.equal(claim.rank, rank);
    assert.equal(claim.award, rankReward.seed);
    assert.equal(claim.egg, rankReward.egg);
    assert.equal(claim.points, 100 - rank);

    if (rank === 1) {
      assert.equal(first.eggAwarded, true);
      assert.ok(first.petGranted, "first place also receives its eligible mystery pet");
      assert.ok(db.documents.has(`studyOwnedItems/${uid}_${first.petAwardId}`));
    } else {
      assert.equal(first.petGranted, false);
    }

    const retry = await claimReward();
    assert.match(retry.error, /đã được nhận rồi/);
    assert.equal(db.documents.get(`studyFarms/${uid}`).seeds[rankReward.seed], 1, "retry never duplicates rewards");
  }
});
