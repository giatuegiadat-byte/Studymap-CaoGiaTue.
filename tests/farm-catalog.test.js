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

test("every pet has a rarity-scaled garden passive", () => {
  const rarityOrder = [
    ["common", 0.02],
    ["uncommon", 0.03],
    ["rare", 0.045],
    ["legendary", 0.065],
    ["mythical", 0.09],
    ["divine", 0.12],
    ["prismatic", 0.15],
    ["transcendent", 0.2]
  ];
  for (const pet of FARM_CATALOG.pets) {
    assert.ok(FARM_CATALOG.getPetPassiveValue(pet) > 0, `${pet.name} needs a working passive`);
    assert.doesNotMatch(FARM_CATALOG.getPetPassiveDescription(pet), /chưa được xác định/i);
    const weatherByPet = {
      firefly: "fog",
      bat: "fog",
      kiwi: "dusk",
      "night-owl": "dusk",
      "moon-moth": "dusk"
    };
    const effects = FARM_CATALOG.getGardenPetEffects({
      pets: [{ instanceId: "test-pet", kind: pet.id }],
      gardenPetIds: ["test-pet"],
      weather: weatherByPet[pet.id] || "sunny"
    });
    assert.ok(Object.values(effects).some((value) => value > 0), `${pet.name} must affect the garden`);
  }
  for (let index = 1; index < rarityOrder.length; index += 1) {
    assert.ok(rarityOrder[index][1] > rarityOrder[index - 1][1], "rarity power must increase at every tier");
  }

  const growthPassive = { effect: "growth" };
  const values = rarityOrder.map(([rarity]) =>
    FARM_CATALOG.getPetPassiveValue({ ...growthPassive, rarity })
  );
  assert.deepEqual(values, [0.012, 0.018, 0.027, 0.039, 0.054, 0.072, 0.09, 0.12]);
});

test("fractional pet XP bonuses accumulate instead of disappearing at harvest rounding", () => {
  const state = {
    produce: {},
    seeds: {},
    pets: [{ instanceId: "garden-pet", experience: 0 }],
    gardenPetIds: ["garden-pet"]
  };
  const effects = {
    extraHarvestChance: 0,
    seedReturnChance: 0,
    experienceBonus: 0.04,
    bonusGemChance: 0
  };

  for (let harvest = 0; harvest < 10; harvest += 1) {
    FARM_CATALOG.applyHarvestPassives(state, "carrot", effects, () => 1);
  }

  assert.equal(state.pets[0].experience, 104);
  assert.equal(state.pets[0].experienceRemainder, 0);
});

test("garden passives only activate for placed pets and stack by rarity", () => {
  const state = {
    pets: [
      { instanceId: "common-seed-pet", kind: "dog", experience: 19_000, hunger: 100 },
      { instanceId: "mythical-seed-pet", kind: "red-fox", experience: 19_000, hunger: 100 }
    ],
    gardenPetIds: ["common-seed-pet"]
  };
  assert.equal(FARM_CATALOG.getGardenPetEffects(state).seedReturnChance, 0.012);

  state.gardenPetIds.push("mythical-seed-pet");
  assert.equal(FARM_CATALOG.getGardenPetEffects(state).seedReturnChance, 0.066);

  state.gardenPetIds = [];
  assert.equal(FARM_CATALOG.getGardenPetEffects(state).seedReturnChance, 0);
});

test("weather applies bounded garden effects and rain waters available crops", () => {
  const rain = FARM_CATALOG.getFarmWeatherEffects("rain");
  assert.equal(rain.growthReduction, 0.12);
  assert.equal(FARM_CATALOG.getCropGrowMs(100_000, rain), 88_000);
  assert.deepEqual(FARM_CATALOG.getFarmWeatherConfig("rain"), {
    icon: "🌧️",
    label: "Mưa tưới",
    summary: "tự tưới cây, cây lớn nhanh hơn",
    autoWater: true,
    effects: { growthReduction: 0.12 }
  });
  assert.equal(
    FARM_CATALOG.combineFarmEffects(
      { growthReduction: 0.45, extraHarvestChance: 0.4 },
      { growthReduction: 0.2, extraHarvestChance: 0.2 }
    ).growthReduction,
    0.5
  );
  assert.equal(
    FARM_CATALOG.combineFarmEffects(
      { growthReduction: 0.45, extraHarvestChance: 0.4 },
      { growthReduction: 0.2, extraHarvestChance: 0.2 }
    ).extraHarvestChance,
    0.5
  );

  const state = {
    weather: "rain",
    weatherAt: 12_345,
    plots: [
      { seedId: "carrot", wateredAt: 0 },
      { seedId: "strawberry", wateredAt: 99 }
    ]
  };
  assert.equal(FARM_CATALOG.applyFarmWeather(state, 20_000), true);
  assert.equal(state.plots[0].wateredAt, 12_345);
  assert.equal(state.plots[1].wateredAt, 99);
  assert.equal(FARM_CATALOG.applyFarmWeather(state, 20_000), false);
});

test("weather-conditioned pet skills wait for matching weather before activating cooldown", () => {
  const pet = { instanceId: "kiwi-1", kind: "kiwi", experience: 19_000, hunger: 100 };
  const state = { pets: [pet], gardenPetIds: [pet.instanceId], weather: "sunny" };
  assert.equal(FARM_CATALOG.getGardenPetEffects(state, "harvest").growthReduction, 0);
  FARM_CATALOG.activateGardenPetEffects(state, "harvest", 10_000);
  assert.deepEqual(state.petCooldowns, {});
  assert.match(FARM_CATALOG.getPetPassiveTriggerLabel(FARM_CATALOG.pets.find(({ id }) => id === "kiwi")), /Chiều tà/);

  state.weather = "dusk";
  assert.ok(FARM_CATALOG.activateGardenPetEffects(state, "harvest", 10_001).growthReduction > 0);
  assert.equal(state.petCooldowns["kiwi-1"], 10_001 + 50_000);
});

test("new dinosaur pets are available from their matching regular eggs", () => {
  const additions = ["raptor", "triceratops", "stegosaurus", "pterodactyl", "brontosaurus"];
  for (const id of additions) {
    const pet = FARM_CATALOG.pets.find((candidate) => candidate.id === id);
    assert.ok(pet, `${id} must be listed`);
    const egg = FARM_CATALOG.eggs.find((candidate) => candidate.rarity === pet.rarity);
    assert.ok(egg, `${id} must have an egg at its rarity`);
    assert.ok(egg.petIds.includes(id), `${id} must be hatchable from its rarity egg`);
    assert.ok(FARM_CATALOG.getPetPassiveValue(pet) > 0);
  }
});

test("pet skills trigger on their garden action and use independent rarity-scaled cooldowns", () => {
  const start = 10_000;
  const state = {
    pets: [
      { instanceId: "dog-a", kind: "dog", experience: 19_000, hunger: 100 },
      { instanceId: "dog-b", kind: "dog", experience: 19_000, hunger: 100 },
      { instanceId: "cat", kind: "cat", experience: 19_000, hunger: 100 }
    ],
    gardenPetIds: ["dog-a", "dog-b", "cat"]
  };

  assert.equal(FARM_CATALOG.getGardenPetEffects(state, "plant", start).seedReturnChance, 0);
  const harvestEffects = FARM_CATALOG.activateGardenPetEffects(state, "harvest", start);
  assert.ok(harvestEffects.seedReturnChance > 0);
  assert.equal(state.petCooldowns["dog-a"], start + 60_000);
  assert.equal(state.petCooldowns["dog-b"], start + 60_000);
  assert.equal(state.petCooldowns.cat, undefined);
  assert.equal(FARM_CATALOG.getGardenPetEffects(state, "harvest", start + 1).seedReturnChance, 0);
  assert.ok(FARM_CATALOG.getGardenPetEffects(state, "harvest", start + 60_000).seedReturnChance > 0);

  const saleEffects = FARM_CATALOG.activateGardenPetEffects(state, "sell", start);
  assert.ok(saleEffects.saleBonus > 0);
  assert.equal(state.petCooldowns.cat, start + 55_000);
});

test("pet levels and hunger scale passive strength and cooldowns within clear bounds", () => {
  const dog = FARM_CATALOG.pets.find(({ id }) => id === "dog");
  const tiredPet = { instanceId: "tired", kind: "dog", experience: 0, hunger: 0 };
  const thrivingPet = { instanceId: "thriving", kind: "dog", experience: 19_000, hunger: 100 };
  const tired = { pets: [tiredPet], gardenPetIds: ["tired"] };
  const thriving = { pets: [thrivingPet], gardenPetIds: ["thriving"] };

  assert.deepEqual(FARM_CATALOG.getPetLevelProgress(0), {
    level: 1,
    experience: 0,
    experienceToNextLevel: 100,
    totalExperience: 0,
    maxLevel: 20
  });
  assert.equal(FARM_CATALOG.getPetLevelProgress(19_000).level, 20);
  assert.ok(FARM_CATALOG.getGardenPetEffects(tired).seedReturnChance < FARM_CATALOG.getGardenPetEffects(thriving).seedReturnChance);
  assert.equal(FARM_CATALOG.getPetPassiveCooldownMs(dog, thrivingPet), 60_000);
  assert.equal(FARM_CATALOG.getPetPassiveCooldownMs(dog, tiredPet), 120_000);
});

test("hunger advances by whole hours only for pets currently in the garden", () => {
  const state = {
    pets: [
      { instanceId: "garden", hunger: 80, lastFedAt: 1_000 },
      { instanceId: "stored", hunger: 80, lastFedAt: 1_000 }
    ],
    gardenPetIds: ["garden"]
  };

  assert.equal(FARM_CATALOG.advancePetHunger(state, 1_000 + 3_600_000 - 1), false);
  assert.equal(FARM_CATALOG.advancePetHunger(state, 1_000 + 3_600_000), true);
  assert.equal(state.pets[0].hunger, 75);
  assert.equal(state.pets[0].lastFedAt, 1_000 + 3_600_000);
  assert.equal(state.pets[1].hunger, 80);
});

test("feeding a pet group is atomic and consumes one food per hungry garden pet", () => {
  const state = {
    petFood: 1,
    pets: [
      { instanceId: "hungry-a", hunger: 20 },
      { instanceId: "hungry-b", hunger: 50 },
      { instanceId: "full", hunger: 100 },
      { instanceId: "stored", hunger: 0 }
    ],
    gardenPetIds: ["hungry-a", "hungry-b", "full"]
  };

  assert.deepEqual(FARM_CATALOG.feedGardenPets(state, state.gardenPetIds, 500), {
    error: "not-enough-food",
    required: 2
  });
  assert.equal(state.petFood, 1);
  assert.equal(state.pets[0].hunger, 20);

  state.petFood = 2;
  assert.deepEqual(FARM_CATALOG.feedGardenPets(state, state.gardenPetIds, 500), {
    fedCount: 2,
    foodRemaining: 0
  });
  assert.equal(state.pets[0].hunger, 60);
  assert.equal(state.pets[1].hunger, 90);
  assert.equal(state.pets[2].hunger, 100);
  assert.equal(state.pets[3].hunger, 0);
  assert.deepEqual(FARM_CATALOG.feedGardenPets(state, ["full"], 600), { error: "already-full" });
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
