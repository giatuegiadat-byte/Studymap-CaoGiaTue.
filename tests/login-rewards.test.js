const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  claimDailyLoginReward,
  claimPetWelcomeReward
} = require("../api/_login-rewards");

function createDatabase(initialDocuments = {}) {
  const documents = new Map(Object.entries(initialDocuments));
  const reference = (path) => ({ path });
  return {
    documents,
    collection(name) {
      return { doc: (id) => reference(`${name}/${id}`) };
    },
    async runTransaction(callback) {
      const writes = [];
      const result = await callback({
        async get(ref) {
          const value = documents.get(ref.path);
          return {
            exists: value !== undefined,
            data: () => value && structuredClone(value)
          };
        },
        set(ref, data, options = {}) {
          writes.push({ type: "set", ref, data, merge: options.merge });
        },
        create(ref, data) {
          assert.equal(documents.has(ref.path), false, "transaction must not create an existing document");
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

test("daily login reward is persisted once and returns the authoritative balance", async () => {
  const db = createDatabase({ "studyProfiles/user-1": { gems: 0, points: 4 } });
  const profileRef = db.collection("studyProfiles").doc("user-1");
  const timestamp = () => "now";

  const first = await claimDailyLoginReward(db, "user-1", profileRef, {}, "2026-12-13", timestamp);
  const retry = await claimDailyLoginReward(db, "user-1", profileRef, {}, "2026-12-13", timestamp);

  assert.deepEqual(first, { claimed: true, gems: 10 });
  assert.deepEqual(retry, { claimed: false, gems: 10 });
  assert.equal(db.documents.get("studyProfiles/user-1").points, 4);
  assert.equal(db.documents.get("studyProfiles/user-1").gems, 10);
  assert.equal(db.documents.get("studyLoginRewards/user-1_2026-12-13").gems, 10);
});

test("daily login reward caps the balance and does not change it on retries", async () => {
  const db = createDatabase({ "studyProfiles/user-1": { gems: 999_999_995 } });
  const profileRef = db.collection("studyProfiles").doc("user-1");

  const first = await claimDailyLoginReward(db, "user-1", profileRef, {}, "2026-12-13", () => null);
  const retry = await claimDailyLoginReward(db, "user-1", profileRef, {}, "2026-12-13", () => null);

  assert.deepEqual(first, { claimed: true, gems: 1_000_000_000 });
  assert.deepEqual(retry, { claimed: false, gems: 1_000_000_000 });
});

test("pet welcome reward is granted once after an eligible first pet selection", async () => {
  const db = createDatabase({
    "studyProfiles/user-1": { gems: 3, pet: "cat", petSelectionRewardEligible: true }
  });
  const profileRef = db.collection("studyProfiles").doc("user-1");

  const first = await claimPetWelcomeReward(db, "user-1", profileRef, {}, () => "now");
  const retry = await claimPetWelcomeReward(db, "user-1", profileRef, {}, () => "later");

  assert.deepEqual(first, { claimed: true, gems: 13 });
  assert.deepEqual(retry, { claimed: false, gems: 13 });
  assert.equal(db.documents.get("studyProfiles/user-1").petSelectionRewardClaimed, true);
  assert.equal(db.documents.get("studyProfiles/user-1").petSelectionRewardEligible, false);
});

test("existing pet profiles never receive the first-pet reward again", async () => {
  const db = createDatabase({
    "studyProfiles/user-1": {
      gems: 8, pet: "cat", petSelectionRewardClaimed: true, petSelectionRewardEligible: false
    }
  });
  const profileRef = db.collection("studyProfiles").doc("user-1");

  const result = await claimPetWelcomeReward(db, "user-1", profileRef, {}, () => "now");

  assert.deepEqual(result, { claimed: false, gems: 8 });
});

test("pet welcome reward is not claimable until a pet is stored", async () => {
  const db = createDatabase({ "studyProfiles/user-1": { gems: 8, pet: "" } });
  const profileRef = db.collection("studyProfiles").doc("user-1");

  const result = await claimPetWelcomeReward(db, "user-1", profileRef, {}, () => "now");

  assert.deepEqual(result, { claimed: false, gems: 8 });
  assert.equal(db.documents.has("studyPetWelcomeRewards/user-1"), false);
});
