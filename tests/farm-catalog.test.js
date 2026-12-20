const test = require("node:test");
const assert = require("node:assert/strict");
const FARM_CATALOG = require("../farm-catalog");

const DAY = 24 * 60 * 60 * 1000;

function matureAnimal(id, kind, now, overrides = {}) {
  return {
    id,
    kind,
    bornAt: now - 8 * DAY,
    lastBreedAt: now - 8 * DAY,
    lastCollectedAt: 0,
    happiness: 3,
    ...overrides
  };
}

test("mature, cared-for animals of the same kind reproduce once", () => {
  const now = 20 * DAY;
  const animals = [
    matureAnimal("hen-a", "chicken", now),
    matureAnimal("hen-b", "chicken", now),
    matureAnimal("cow-a", "cow", now)
  ];

  const result = FARM_CATALOG.breedAnimals(animals, now, 10, () => "chick-1");

  assert.equal(result.bredKind, "chicken");
  assert.equal(result.animals.length, 4);
  assert.deepEqual(result.animals.slice(0, 2).map(({ happiness, lastBreedAt }) => ({
    happiness,
    lastBreedAt
  })), [
    { happiness: 0, lastBreedAt: now },
    { happiness: 0, lastBreedAt: now }
  ]);
  assert.deepEqual(result.animals[3], {
    id: "chick-1",
    kind: "chicken",
    bornAt: now,
    lastCollectedAt: 0,
    lastBreedAt: now,
    happiness: 0
  });
});

test("animals do not reproduce before maturity, cooldown, or enough care", () => {
  const now = 20 * DAY;
  const cases = [
    [
      matureAnimal("hen-a", "chicken", now, { bornAt: now - 2 * DAY }),
      matureAnimal("hen-b", "chicken", now)
    ],
    [
      matureAnimal("hen-a", "chicken", now, { lastBreedAt: now - 6 * DAY }),
      matureAnimal("hen-b", "chicken", now)
    ],
    [
      matureAnimal("hen-a", "chicken", now, { happiness: 2 }),
      matureAnimal("hen-b", "chicken", now)
    ],
    [
      matureAnimal("hen-a", "chicken", now),
      matureAnimal("cow-a", "cow", now)
    ]
  ];

  for (const animals of cases) {
    const result = FARM_CATALOG.breedAnimals(animals, now, 10, () => "unexpected");
    assert.equal(result.bredKind, "");
    assert.equal(result.animals.length, animals.length);
  }
});

test("animal population never exceeds the farm limit", () => {
  const now = 20 * DAY;
  const animals = Array.from({ length: 10 }, (_, index) =>
    matureAnimal(`hen-${index}`, "chicken", now)
  );

  const result = FARM_CATALOG.breedAnimals(animals, now, 10, () => "unexpected");

  assert.equal(result.bredKind, "");
  assert.equal(result.animals.length, 10);
});

test("seed prices scale by rarity and first-cycle crop returns stay below purchase price", () => {
  const expectedPrices = {
    common: { buy: 5, sell: 1 },
    uncommon: { buy: 8, sell: 1 },
    rare: { buy: 14, sell: 2 },
    legendary: { buy: 22, sell: 4 },
    mythical: { buy: 38, sell: 6 },
    divine: { buy: 65, sell: 10 },
    prismatic: { buy: 110, sell: 18 },
    transcendent: { buy: 180, sell: 30 }
  };
  for (const seed of FARM_CATALOG.seeds) {
    const expected = expectedPrices[seed.rarity];
    assert.equal(seed.price, expected.buy, `${seed.name} purchase price`);
    assert.equal(seed.sellGems, expected.sell, `${seed.name} harvest reward`);
    assert.ok(seed.sellGems * seed.harvestLimit < seed.price, `${seed.name} must not create gems from purchased seeds`);
    if (seed.harvest === "multiple") assert.equal(seed.regrowMs, 4 * 60 * 1000);
  }
});

test("weekly reward pets have rarity values but cannot hatch from regular eggs", () => {
  const weeklyPets = [
    "firefly", "koi", "red-panda", "cloud-rabbit", "crystal-fox", "star-deer",
    "moon-moth", "coral-otter", "moon-cat", "season-pet", "top-dragon"
  ];
  for (const id of weeklyPets) {
    const pet = FARM_CATALOG.pets.find((candidate) => candidate.id === id);
    assert.ok(pet, `${id} must exist in the catalog`);
    assert.equal(pet.leaderboardOnly, true);
    assert.ok(pet.sellGems > 0);
    assert.ok(FARM_CATALOG.eggs.every((egg) => !egg.petIds.includes(id)), `${id} must stay exclusive to leaderboard rewards`);
  }
});

test("single-harvest crops disappear while multi-harvest crops regrow on a longer cycle", () => {
  const seed = FARM_CATALOG.seeds.find(({ id }) => id === "strawberry");
  const firstCrop = { seedId: seed.id, plantedAt: 100, wateredAt: 50, harvestCount: 0 };
  const secondCrop = FARM_CATALOG.nextCropAfterHarvest(firstCrop, seed, 200);

  assert.equal(secondCrop.harvestCount, 1);
  assert.equal(secondCrop.plantedAt, 200);
  assert.equal(secondCrop.wateredAt, 0);
  const exhaustedCrop = FARM_CATALOG.nextCropAfterHarvest(secondCrop, seed, 300);
  assert.equal(exhaustedCrop.harvestCount, 0);
  assert.equal(exhaustedCrop.seedId, seed.id);
  assert.equal(exhaustedCrop.plantedAt, 300);
  assert.equal(exhaustedCrop.growMs, seed.regrowMs);
  assert.equal(exhaustedCrop.growMs, 4 * 60 * 1000);
  assert.equal(FARM_CATALOG.isCropExhausted(exhaustedCrop, seed), false);
  assert.equal(FARM_CATALOG.canHarvestCrop(exhaustedCrop, seed, 300 + seed.growMs), false);
  assert.equal(FARM_CATALOG.canHarvestCrop(exhaustedCrop, seed, 300 + seed.regrowMs, {}), false);
  assert.equal(FARM_CATALOG.canHarvestCrop(
    { ...exhaustedCrop, wateredAt: 350 },
    seed,
    300 + seed.regrowMs,
    {}
  ), true);

  const singleHarvestSeed = FARM_CATALOG.seeds.find(({ id }) => id === "carrot");
  const harvestedCarrot = FARM_CATALOG.nextCropAfterHarvest({
    seedId: singleHarvestSeed.id,
    plantedAt: 100,
    wateredAt: 50,
    harvestCount: 0
  }, singleHarvestSeed, 400);
  assert.equal(harvestedCarrot, null);
});

test("bulk harvest collects only watered, mature crops with remaining harvests", () => {
  const seed = FARM_CATALOG.seeds.find(({ id }) => id === "strawberry");
  const result = FARM_CATALOG.harvestReadyCrops([
    { seedId: seed.id, plantedAt: 100, wateredAt: 101, harvestCount: 0 },
    { seedId: seed.id, plantedAt: 100, wateredAt: 0, harvestCount: 0 },
    { seedId: seed.id, plantedAt: 100, wateredAt: 101, harvestCount: seed.harvestLimit }
  ], {}, 100 + seed.growMs);

  assert.equal(result.harvestedCount, 1);
  assert.equal(result.produce.strawberry, 1);
  assert.equal(result.plots[0].harvestCount, 1);
  assert.equal(result.plots[1].harvestCount, 0);
  assert.equal(result.plots[2].harvestCount, seed.harvestLimit);
});

test("bulk harvest does nothing when no crop is ready", () => {
  const seed = FARM_CATALOG.seeds.find(({ id }) => id === "strawberry");
  const plots = [
    null,
    { seedId: seed.id, plantedAt: 100, wateredAt: 0, harvestCount: 0 },
    { seedId: seed.id, plantedAt: 100 + seed.growMs, wateredAt: 101, harvestCount: 0 },
    { seedId: "unknown-seed", plantedAt: 100, wateredAt: 101, harvestCount: 0 }
  ];
  const produce = {};
  const result = FARM_CATALOG.harvestReadyCrops(plots, produce, 100 + seed.growMs);

  assert.equal(result.harvestedCount, 0);
  assert.deepEqual(result.plots, plots);
  assert.deepEqual(result.produce, produce);
});
