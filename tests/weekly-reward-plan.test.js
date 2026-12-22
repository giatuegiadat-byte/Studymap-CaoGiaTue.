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
        },
        delete(ref) {
          writes.push({ type: "delete", ref });
        }
      });
      for (const write of writes) {
        if (write.type === "delete") {
          documents.delete(write.ref.path);
          continue;
        }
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

test("weekly reward plan is randomized once on the server and stable for every claim that week", async () => {
  const db = createDatabase();
  const randomValues = [3, 2];
  const firstPlan = await handler.getWeeklyRewardPlan(db, "2026-12-14", () => randomValues.shift());
  const retryPlan = await handler.getWeeklyRewardPlan(db, "2026-12-14", () => 0);

  assert.deepEqual(retryPlan, firstPlan);
  assert.equal(db.documents.get("studyWeeklyRewardPlans/2026-12-14").rewardIndex, 3);
  assert.equal(db.documents.get("studyWeeklyRewardPlans/2026-12-14").petPoolIndex, 2);
  assert.deepEqual(
    handler.weeklyRewardForRank("2026-12-14", 1, firstPlan),
    handler.weeklyRewardForRank("2026-12-14", 1, retryPlan)
  );
  assert.deepEqual(
    handler.weeklyMysteryPetCandidates("2026-12-14", 1, true, firstPlan),
    handler.weeklyMysteryPetCandidates("2026-12-14", 1, true, retryPlan)
  );
});

test("consecutive weekly plans do not repeat the same seed set or pet pool", async () => {
  const db = createDatabase({
    "studyWeeklyRewardPlans/2026-12-07": {
      week: "2026-12-07",
      rewardIndex: 3,
      petPoolIndex: 2
    }
  });
  const choices = [3, 2];
  const nextPlan = await handler.getWeeklyRewardPlan(
    db,
    "2026-12-14",
    () => choices.shift()
  );
  const previous = await handler.getWeeklyRewardPlan(db, "2026-12-07");

  assert.notDeepEqual(nextPlan.reward, previous.reward);
  assert.notDeepEqual(nextPlan.petPool, previous.petPool);
});

test("weekly awards use the grade recorded in the ranked entry for the all-study board", () => {
  const entry = { data: () => ({ grade: "8" }) };

  assert.equal(handler.weeklyRewardGrade("all", "all", entry, "6"), "8");
  assert.equal(handler.weeklyRewardGrade("grade", "7", entry, "6"), "7");
  assert.equal(handler.weeklyRewardGrade("all", "all", { data: () => ({ grade: "invalid" }) }, "6"), "6");
});

test("weekly reward plans rotate seeds for all top three and scale pet odds by rank", () => {
  const { seeds } = require("../farm-catalog");
  const rarityRank = { common: 1, uncommon: 2, rare: 3, legendary: 4, mythical: 5, divine: 6, prismatic: 7, transcendent: 8 };
  const topSeeds = new Set();
  const secondSeeds = new Set();
  const thirdSeeds = new Set();
  const topEggs = new Set();
  const secondEggs = new Set();
  for (let weekIndex = 0; weekIndex < 8; weekIndex += 1) {
    const weekDate = new Date(Date.UTC(2026, 11, 14 + weekIndex * 7));
    const week = weekDate.toISOString().slice(0, 10);
    const first = handler.weeklyRewardForRank(week, 1);
    const second = handler.weeklyRewardForRank(week, 2);
    const third = handler.weeklyRewardForRank(week, 3);

    assert.ok(seeds.some(({ id }) => id === first.seed));
    assert.ok(seeds.some(({ id }) => id === second.seed));
    assert.ok(seeds.some(({ id }) => id === third.seed));
    topSeeds.add(first.seed);
    secondSeeds.add(second.seed);
    thirdSeeds.add(third.seed);
    topEggs.add(first.egg);
    secondEggs.add(second.egg);
    assert.ok(rarityRank[seeds.find(({ id }) => id === first.seed).rarity] > rarityRank[seeds.find(({ id }) => id === second.seed).rarity]);
    assert.ok(rarityRank[seeds.find(({ id }) => id === second.seed).rarity] > rarityRank[seeds.find(({ id }) => id === third.seed).rarity]);
    assert.notEqual(first.egg, second.egg, "weekly egg rewards must differ between first and second place");
    assert.equal(handler.weeklyRewardForRank(week, 4), null);
  }
  assert.equal(topSeeds.size, 8);
  assert.equal(secondSeeds.size, 8);
  assert.equal(thirdSeeds.size, 8);
  assert.equal(topEggs.size, 8, "first-place egg rewards do not repeat until the eight-week cycle restarts");
  assert.equal(secondEggs.size, 8, "second-place egg rewards do not repeat until the eight-week cycle restarts");
  assert.deepEqual(
    handler.weeklyRewardForRank("2027-02-08", 1),
    handler.weeklyRewardForRank("2027-04-05", 1),
    "first-place rewards repeat only when the eight-week cycle restarts"
  );
  assert.deepEqual(
    handler.weeklyRewardForRank("2027-02-08", 2),
    handler.weeklyRewardForRank("2027-04-05", 2),
    "second-place rewards repeat only when the eight-week cycle restarts"
  );
  assert.deepEqual(
    handler.weeklyRewardForRank("2027-02-08", 3),
    handler.weeklyRewardForRank("2027-04-05", 3),
    "third-place rewards repeat only when the eight-week cycle restarts"
  );
  assert.equal(handler.weeklyPetDropChanceForRank(1), 100);
  assert.equal(handler.weeklyPetDropChanceForRank(2), 70);
  assert.equal(handler.weeklyPetDropChanceForRank(3), 40);
  assert.equal(handler.weeklyPetDropChanceForRank(4), 0);
});

test("claim transaction grants each top-three rank its random weekly pet chance once", async () => {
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
      serverTimestamp: () => "test-time",
      randomInt: () => 0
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
    assert.equal(first.petChancePercent, handler.weeklyPetDropChanceForRank(rank));
    assert.equal(first.petRollAttempted, true);
    assert.equal(first.petGranted, true, `rank ${rank} receives a pet when its random roll succeeds`);
    assert.ok(first.petAwardId);
    assert.equal(claim.petChancePercent, first.petChancePercent);
    assert.ok(db.documents.has(`studyOwnedItems/${uid}_${first.petAwardId}`));
    assert.equal(first.eggAwarded, rank < 3 && Boolean(rankReward.egg));

    const retry = await claimReward();
    assert.match(retry.error, /đã được nhận rồi/);
    assert.equal(db.documents.get(`studyFarms/${uid}`).seeds[rankReward.seed], 1, "retry never duplicates rewards");
  }
});

test("weekly reward rejects invalid item plans without writing inventory or a claim", async () => {
  const uid = "invalid-reward";
  const week = "2026-12-07";
  const db = createDatabase({
    [`studyProfiles/${uid}`]: { uid, grade: "6", owned: ["default"] }
  });
  const expectedReward = handler.weeklyRewardForRank(week, 1);
  const result = await handler.grantWeeklyReward(db, {
    uid,
    grade: "6",
    rank: 1,
    week,
    profile: { uid, grade: "6", owned: ["default"] },
    rankReward: { ...expectedReward, seed: "not-a-seed" },
    points: 100,
    serverTimestamp: () => "test-time"
  });

  assert.match(result.error, /không khớp/);
  assert.equal(db.documents.has(`studyFarms/${uid}`), false);
  assert.equal(db.documents.has(`studyWeeklySeedClaims/${week}_6_${uid}`), false);
});

test("weekly reward refuses to exceed the seed or egg inventory limits", async () => {
  const week = "2026-12-07";
  const uid = "full-inventory";
  const reward = handler.weeklyRewardForRank(week, 1);
  const db = createDatabase({
    [`studyProfiles/${uid}`]: { uid, grade: "6", owned: ["default"] },
    [`studyFarms/${uid}`]: {
      seeds: { [reward.seed]: 99 },
      eggs: { [reward.egg]: 0 }
    }
  });
  const claim = () => handler.grantWeeklyReward(db, {
    uid,
    grade: "6",
    rank: 1,
    week,
    profile: { uid, grade: "6", owned: ["default"] },
    rankReward: reward,
    points: 100,
    serverTimestamp: () => "test-time",
    randomInt: () => 99
  });

  assert.match((await claim()).error, /hạt giống tương ứng đã đầy/);
  assert.equal(db.documents.has(`studyWeeklySeedClaims/${week}_6_${uid}`), false);
  assert.equal(db.documents.get(`studyFarms/${uid}`).seeds[reward.seed], 99);

  db.documents.get(`studyFarms/${uid}`).seeds[reward.seed] = 0;
  db.documents.get(`studyFarms/${uid}`).eggs[reward.egg] = 20;
  assert.match((await claim()).error, /Kho trứng đã đầy/);
  assert.equal(db.documents.has(`studyWeeklySeedClaims/${week}_6_${uid}`), false);
  assert.equal(db.documents.get(`studyFarms/${uid}`).eggs[reward.egg], 20);
});

test("grade and all-StudyMap weekly awards can be claimed independently", async () => {
  const uid = "dual-rank";
  const grade = "7";
  const week = "2026-12-07";
  const profile = { uid, grade, owned: ["default"] };
  const db = createDatabase({
    [`studyProfiles/${uid}`]: profile
  });
  const rankReward = handler.weeklyRewardForRank(week, 1);
  const grant = (scope) => handler.grantWeeklyReward(db, {
    uid,
    grade,
    scope,
    rank: 1,
    week,
    profile,
    rankReward,
    points: 200,
    serverTimestamp: () => "test-time",
    randomInt: (max) => max === 100 ? 99 : 0
  });

  const gradeReward = await grant("grade");
  const globalReward = await grant("all");
  const gradeClaimPath = `studyWeeklySeedClaims/${week}_${grade}_${uid}`;
  const globalClaimPath = `studyWeeklySeedClaims/${week}_all_${uid}`;

  assert.equal(gradeReward.error, undefined);
  assert.equal(globalReward.error, undefined);
  assert.equal(db.documents.get(gradeClaimPath).scope, grade);
  assert.equal(db.documents.get(globalClaimPath).scope, "all");
  assert.equal(db.documents.get(`studyFarms/${uid}`).seeds[rankReward.seed], 2);
  assert.match((await grant("grade")).error, /đã được nhận rồi/);
  assert.match((await grant("all")).error, /đã được nhận rồi/);
});

test("weekly reward grant rejects users outside the top three without writing rewards", async () => {
  const db = createDatabase();
  const result = await handler.grantWeeklyReward(db, {
    uid: "rank-4",
    grade: "6",
    rank: 4,
    week: "2026-12-07",
    profile: { uid: "rank-4", grade: "6", owned: ["default"] },
    rankReward: null,
    points: 10,
    serverTimestamp: () => "test-time",
    randomInt: () => 0
  });

  assert.match(result.error, /Top 1–3/);
  assert.equal(db.documents.size, 0);
});

test("second- and third-place pet rolls can fail at their probability boundary", async () => {
  for (const rank of [2, 3]) {
    const uid = `missed-rank-${rank}`;
    const week = "2026-12-07";
    const profile = { uid, grade: "6", owned: ["default"] };
    const db = createDatabase({ [`studyProfiles/${uid}`]: profile });
    const chance = handler.weeklyPetDropChanceForRank(rank);
    const result = await handler.grantWeeklyReward(db, {
      uid,
      grade: "6",
      rank,
      week,
      profile,
      rankReward: handler.weeklyRewardForRank(week, rank),
      points: 100 - rank,
      serverTimestamp: () => "test-time",
      randomInt: (max) => max === 100 ? chance : 0
    });
    const claim = db.documents.get(`studyWeeklySeedClaims/${week}_6_${uid}`);

    assert.equal(result.petGranted, false);
    assert.equal(result.petAwardId, "");
    assert.equal(result.petRollAttempted, true);
    assert.equal(claim.petChancePercent, chance);
    assert.equal(claim.petAwarded, false);
  }
});

test("weekly pet pool rotates to different pets each week", async () => {
  const awardedPets = new Set();
  for (let weekIndex = 0; weekIndex < 4; weekIndex += 1) {
    const date = new Date(Date.UTC(2026, 11, 7 + weekIndex * 7));
    const week = date.toISOString().slice(0, 10);
    const uid = `rotation-${weekIndex}`;
    const profile = { uid, grade: "6", owned: ["default"] };
    const db = createDatabase({ [`studyProfiles/${uid}`]: profile });
    const result = await handler.grantWeeklyReward(db, {
      uid,
      grade: "6",
      rank: 1,
      week,
      profile,
      rankReward: handler.weeklyRewardForRank(week, 1),
      points: 100,
      serverTimestamp: () => "test-time",
      randomInt: () => 0
    });
    awardedPets.add(result.petAwardId);
  }
  assert.equal(awardedPets.size, 4);
});

test("pet chance is separate from the rarity-weighted pet selection", async () => {
  const week = "2026-12-07";
  const candidates = handler.weeklyMysteryPetCandidates(
    week,
    1,
    true
  );
  assert.deepEqual(candidates, [
    ["moon-cat", 50],
    ["crystal-fox", 500],
    ["star-deer", 150],
    ["top-dragon", 2]
  ]);
  assert.equal(handler.selectWeeklyMysteryPet(candidates, () => 0), "moon-cat");
  assert.equal(handler.selectWeeklyMysteryPet(candidates, () => 50), "crystal-fox");
  assert.equal(handler.selectWeeklyMysteryPet(candidates, () => 550), "star-deer");
  assert.equal(handler.selectWeeklyMysteryPet(candidates, () => 700), "top-dragon");

  const randomCalls = [];
  const uid = "rarity-roll";
  const profile = { uid, grade: "6", owned: ["default"] };
  const db = createDatabase({ [`studyProfiles/${uid}`]: profile });
  const result = await handler.grantWeeklyReward(db, {
    uid,
    grade: "6",
    rank: 2,
    week,
    profile,
    rankReward: handler.weeklyRewardForRank(week, 2),
    points: 90,
    serverTimestamp: () => "test-time",
    randomInt: (maximum) => {
      randomCalls.push(maximum);
      return 0;
    }
  });
  assert.deepEqual(randomCalls, [100, 700], "rank chance is rolled first, then available pets are rolled by rarity weight");
  assert.equal(result.petChancePercent, 70);
  assert.equal(result.petGranted, true);
  assert.equal(result.petAwardId, "moon-cat");
});

test("owned pets remain eligible for another weekly roll and duplicate copies stay owned", async () => {
  const uid = "duplicate-pet";
  const profile = { uid, grade: "6", owned: ["default"] };
  const db = createDatabase({ [`studyProfiles/${uid}`]: profile });
  const rank = 1;
  const roll = async (week) => handler.grantWeeklyReward(db, {
    uid,
    grade: "6",
    rank,
    week,
    profile: db.documents.get(`studyProfiles/${uid}`),
    rankReward: handler.weeklyRewardForRank(week, rank),
    points: 100,
    serverTimestamp: () => "test-time",
    randomInt: () => 0
  });

  const first = await roll("2026-12-07");
  const second = await roll("2027-01-04");
  assert.equal(first.petAwardId, "moon-cat");
  assert.equal(second.petAwardId, first.petAwardId, "the same pet remains in the next matching weekly pool");
  assert.equal(db.documents.get(`studyOwnedItems/${uid}_moon-cat`).copies, 2);
  assert.equal(db.documents.get(`studyProfiles/${uid}`).petCopies["moon-cat"], 2);
  assert.equal(db.documents.get(`studyProfiles/${uid}`).owned.filter((pet) => pet === "moon-cat").length, 1);
  assert.equal(handler.sellPetCopy, undefined, "collectible pet copies are not sold from the shop");
});

test("weekly pet grants never reduce copies when profile and item records disagree", async () => {
  const uid = "stale-pet-copy-count";
  const week = "2026-12-07";
  const profile = {
    uid,
    grade: "6",
    owned: ["default", "moon-cat"],
    petCopies: { "moon-cat": 1 }
  };
  const db = createDatabase({
    [`studyProfiles/${uid}`]: profile,
    [`studyOwnedItems/${uid}_moon-cat`]: { uid, itemId: "moon-cat", copies: 3 }
  });
  const result = await handler.grantWeeklyReward(db, {
    uid,
    grade: "6",
    rank: 1,
    week,
    profile,
    rankReward: handler.weeklyRewardForRank(week, 1),
    points: 100,
    serverTimestamp: () => "test-time",
    randomInt: () => 0
  });

  assert.equal(result.petAwardId, "moon-cat");
  assert.equal(db.documents.get(`studyOwnedItems/${uid}_moon-cat`).copies, 4);
  assert.equal(db.documents.get(`studyProfiles/${uid}`).petCopies["moon-cat"], 4);
});

test("weekly pet inventory has no ten-pet collection cap", async () => {
  const uid = "large-pet-inventory";
  const existingOwned = [
    "owl", "fox", "moon-cat", "season-pet", "top-dragon", "firefly", "koi", "red-panda",
    "cloud-rabbit", "crystal-fox", "star-deer", "moon-moth", "coral-otter"
  ];
  const profile = { uid, grade: "6", owned: ["default", ...existingOwned] };
  const db = createDatabase({
    [`studyProfiles/${uid}`]: profile,
    [`studyOwnedItems/${uid}_top-dragon`]: { uid, itemId: "top-dragon", copies: 1 }
  });
  const week = "2026-12-07";
  const result = await handler.grantWeeklyReward(db, {
    uid,
    grade: "6",
    rank: 1,
    week,
    profile,
    rankReward: handler.weeklyRewardForRank(week, 1),
    points: 100,
    serverTimestamp: () => "test-time",
    randomInt: () => 0
  });

  assert.equal(result.petGranted, true);
  assert.equal(result.petAwardId, "moon-cat");
});
