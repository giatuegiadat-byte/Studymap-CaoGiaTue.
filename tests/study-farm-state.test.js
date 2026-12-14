const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/study");

test("farm compaction keeps game state and removes oversized legacy fields", () => {
  const source = {
    plots: [{
      seedId: "carrot",
      kind: "common",
      plantedAt: 100,
      wateredAt: 200,
      lastSeedAt: 100,
      legacyPayload: "x".repeat(1_100_000)
    }],
    animals: [{
      id: "animal-1",
      kind: "chicken",
      bornAt: 100,
      lastCollectedAt: 0,
      lastBreedAt: 100,
      happiness: 3,
      legacyPayload: "x".repeat(1_100_000)
    }],
    pets: [{
      instanceId: "pet-1",
      kind: "dog",
      age: 2,
      happiness: 80,
      legacyPayload: "x".repeat(1_100_000)
    }],
    seeds: { carrot: 4 },
    eggs: {},
    equippedPets: ["pet-1"],
    weather: "sunny",
    weatherAt: 300,
    starterAnimalGranted: true,
    legacyPayload: "x".repeat(1_100_000)
  };

  const compacted = handler.farmState(source);

  assert.equal(compacted.seeds.carrot, 4);
  assert.equal(compacted.plots[0].wateredAt, 200);
  assert.equal(compacted.animals[0].id, "animal-1");
  assert.equal(compacted.pets[0].kind, "dog");
  assert.deepEqual(compacted.equippedPets, ["pet-1"]);
  assert.equal(Object.hasOwn(compacted, "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.plots[0], "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.animals[0], "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.pets[0], "legacyPayload"), false);
  assert.ok(Buffer.byteLength(JSON.stringify(compacted)) < 100_000);
});