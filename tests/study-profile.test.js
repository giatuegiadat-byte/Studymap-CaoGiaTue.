const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  needsStudyProfileCompaction,
  normalizeStudyProfile
} = require("../api/_study-profile");

test("profile compaction preserves game fields and drops oversized legacy fields", () => {
  const source = {
    displayName: "Học sinh",
    grade: "8",
    avatar: "comet",
    pet: "fox",
    gems: 125,
    points: 900,
    owned: ["default", "comet", "fox"],
    frame: "rainbow",
    ownedFrames: ["rainbow"],
    petSelectionRewardEligible: false,
    petSelectionRewardClaimed: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    studyHistory: "x".repeat(1_100_000)
  };

  const compacted = normalizeStudyProfile(source);

  assert.equal(compacted.gems, 125);
  assert.deepEqual(compacted.owned, ["default", "comet", "fox"]);
  assert.equal(compacted.frame, "rainbow");
  assert.equal(Object.hasOwn(compacted, "studyHistory"), false);
  assert.equal(needsStudyProfileCompaction(source), true);
  assert.equal(needsStudyProfileCompaction(compacted), false);
  assert.ok(Buffer.byteLength(JSON.stringify(compacted)) < 10_000);
});

test("profile compaction bounds owned item arrays", () => {
  const source = { owned: Array.from({ length: 10_000 }, (_, index) => `item-${index}`) };

  const compacted = normalizeStudyProfile(source);

  assert.equal(compacted.owned.length, 100);
  assert.equal(needsStudyProfileCompaction(source), true);
});

test("profile compaction leaves legacy pet reward flags unset", () => {
  const compacted = normalizeStudyProfile({ pet: "cat" });

  assert.equal(Object.hasOwn(compacted, "petSelectionRewardEligible"), false);
  assert.equal(Object.hasOwn(compacted, "petSelectionRewardClaimed"), false);
});

test("profile compaction preserves valid duplicate pet counts and removes invalid counts", () => {
  const compacted = normalizeStudyProfile({
    owned: ["default", "moon-cat"],
    petCopies: { "moon-cat": 3, invalid_key: 2, "zero-pet": 0, "fraction-pet": 1.5 }
  });

  assert.deepEqual(compacted.petCopies, { "moon-cat": 3 });
  assert.equal(needsStudyProfileCompaction({
    owned: ["default", "moon-cat"],
    petCopies: { "moon-cat": 3, invalid_key: 2 }
  }), true);
});