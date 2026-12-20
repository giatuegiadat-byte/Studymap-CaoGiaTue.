const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/study");

test("farm compaction preserves game state and migrates crop regrowth without losing plots", () => {
  const source = {
    plots: [{
      seedId: "carrot",
      kind: "common",
      plantedAt: 100,
      wateredAt: 200,
      lastSeedAt: 100,
      harvestCount: 0,
      legacyPayload: "x".repeat(1_100_000)
    }, {
      seedId: "strawberry",
      kind: "common",
      plantedAt: 150,
      wateredAt: 0,
      lastSeedAt: 150,
      lastHarvestAt: 200,
      harvestCount: 2,
      growMs: 1
    }, {
      seedId: "carrot",
      kind: "common",
      plantedAt: 100,
      wateredAt: 0,
      lastSeedAt: 100,
      lastHarvestAt: 200,
      harvestCount: 1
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
  assert.equal(compacted.plots[0].harvestCount, 0);
  assert.equal(compacted.plots[1].harvestCount, 0);
  assert.equal(compacted.plots[1].plantedAt, 200);
  assert.equal(
    compacted.plots[1].growMs,
    require("../farm-catalog").seeds.find(({ id }) => id === "strawberry").regrowMs
  );
  assert.equal(compacted.plots[2], null);
  assert.equal(compacted.animals[0].id, "animal-1");
  assert.equal(compacted.pets[0].kind, "dog");
  assert.deepEqual(compacted.equippedPets, ["pet-1"]);
  assert.equal(Object.hasOwn(compacted, "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.plots[0], "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.animals[0], "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.pets[0], "legacyPayload"), false);
  assert.ok(Buffer.byteLength(JSON.stringify(compacted)) < 100_000);
});

test("farm state keeps the full pet collection while migrating only ten pets into the garden", () => {
  const source = {
    pets: Array.from({ length: 12 }, (_, index) => ({
      instanceId: `pet-${index + 1}`,
      kind: "dog",
      age: 1,
      happiness: 100
    }))
  };

  const compacted = handler.farmState(source);

  assert.equal(compacted.pets.length, 12);
  assert.deepEqual(compacted.gardenPetIds, Array.from({ length: 10 }, (_, index) => `pet-${index + 1}`));
});

test("farm state validates and caps explicitly placed garden pets", () => {
  const source = {
    pets: Array.from({ length: 12 }, (_, index) => ({
      instanceId: `pet-${index + 1}`,
      kind: "dog",
      age: 1,
      happiness: 100
    })),
    gardenPetIds: ["pet-12", "pet-12", "missing-pet", "pet-11", ...Array.from({ length: 10 }, (_, index) => `pet-${index + 1}`)]
  };

  const compacted = handler.farmState(source);

  assert.deepEqual(compacted.gardenPetIds, ["pet-12", "pet-11", ...Array.from({ length: 8 }, (_, index) => `pet-${index + 1}`)]);
});

test("a newly hatched pet stays in the backpack until the player places it in the garden", () => {
  const gardenPetIds = ["pet-1", "pet-2"];
  const beforeHatch = handler.farmState({
    pets: gardenPetIds.map((instanceId) => ({
      instanceId,
      kind: "dog",
      age: 1,
      happiness: 100
    })),
    gardenPetIds
  });

  beforeHatch.pets.push({
    instanceId: "newly-hatched-pet",
    kind: "cat",
    age: 1,
    happiness: 100
  });
  const afterHatch = handler.farmState(beforeHatch);

  assert.equal(afterHatch.pets.some(({ instanceId }) => instanceId === "newly-hatched-pet"), true);
  assert.deepEqual(afterHatch.gardenPetIds, gardenPetIds);
});