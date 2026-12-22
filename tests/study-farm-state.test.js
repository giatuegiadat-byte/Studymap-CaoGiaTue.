const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/study");
const FARM_CATALOG = require("../farm-catalog");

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
      experience: 15,
      experienceRemainder: 0.4,
      legacyPayload: "x".repeat(1_100_000)
    }],
    petCooldowns: { "pet-1": 600, "missing-pet": 700 },
    seeds: { carrot: 4 },
    produce: { carrot: 3, strawberry: 5, egg: 2 },
    eggs: {},
    equippedPets: ["pet-1"],
    weather: "rain",
    weatherAt: 300,
    starterAnimalGranted: true,
    legacyPayload: "x".repeat(1_100_000)
  };

  const compacted = handler.farmState(source);

  assert.equal(compacted.seeds.carrot, 4);
  assert.equal(compacted.produce.carrot, 3);
  assert.equal(compacted.produce.strawberry, 5);
  assert.equal(compacted.produce.egg, 2);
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
  assert.equal(compacted.pets[0].experience, 15);
  assert.equal(compacted.pets[0].experienceRemainder, 0.4);
  assert.equal(compacted.pets[0].hunger, 100);
  assert.equal(compacted.pets[0].lastFedAt, 0);
  assert.equal(compacted.petFood, 0);
  assert.deepEqual(compacted.petCooldowns, { "pet-1": 600 });
  assert.deepEqual(compacted.equippedPets, ["pet-1"]);
  assert.equal(compacted.weather, "rain");
  assert.equal(compacted.weatherAt, 300);
  assert.equal(Object.hasOwn(compacted, "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.plots[0], "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.animals[0], "legacyPayload"), false);
  assert.equal(Object.hasOwn(compacted.pets[0], "legacyPayload"), false);
  assert.ok(Buffer.byteLength(JSON.stringify(compacted)) < 100_000);
});

test("farm state bounds learned pet food and normalizes hunger for existing pets", () => {
  const state = handler.farmState({
    petFood: 2_000,
    pets: [{
      instanceId: "pet-1",
      kind: "dog",
      hunger: 130,
      lastFedAt: 1234
    }],
    gardenPetIds: ["pet-1"]
  });

  assert.equal(state.petFood, 999);
  assert.equal(state.pets[0].hunger, 100);
  assert.equal(state.pets[0].lastFedAt, 1234);

  const invalidHunger = handler.farmState({
    petFood: -3,
    pets: [{ instanceId: "pet-2", kind: "dog", hunger: -12 }],
    gardenPetIds: ["pet-2"]
  });
  assert.equal(invalidHunger.petFood, 0);
  assert.equal(invalidHunger.pets[0].hunger, 0);
});

test("pet feeding and buying are server-managed farm operations", () => {
  const apiSource = require("node:fs").readFileSync(require("node:path").join(__dirname, "../api/study.js"), "utf8");
  const featureSource = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");
  const answerHandler = apiSource.slice(apiSource.indexOf('if (action === "answer-submit")'), apiSource.indexOf('if (action === "shop-redeem")'));
  const farmActionHandler = apiSource.slice(apiSource.indexOf('if (action === "farm-action")'), apiSource.indexOf('return json(res, 400, { error: "Thao tác StudyMap không hợp lệ." })'));

  assert.match(answerHandler, /const foodGranted = !petFoodClaim\.exists && updatedFarm\.petFood < 999/);
  assert.match(answerHandler, /transaction\.create\(petFoodClaimRef/);
  assert.match(farmActionHandler, /operation === "feed-pet"/);
  assert.match(farmActionHandler, /operation === "feed-all-pets"/);
  assert.match(farmActionHandler, /operation === "buy-pet-food"/);
  assert.match(farmActionHandler, /FARM_CATALOG\.feedGardenPets/);
  assert.match(featureSource, /"feed-pet", "feed-all-pets", "buy-pet-food"\]\.includes\(operation\)\) throw error/);
  assert.match(featureSource, /Chăm cả đàn pet/);
  assert.match(featureSource, /Mua \$\{FARM_CATALOG\.petFeedPurchaseAmount\} 🍎/);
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

test("successful purchases show visible celebration feedback", () => {
  const studySource = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");
  const legacySource = require("node:fs").readFileSync(require("node:path").join(__dirname, "../script.js"), "utf8");

  assert.match(studySource, /function showPurchaseCelebration/);
  assert.match(studySource, /Đã mua thành công!/);
  assert.match(studySource, /showPurchaseCelebration/);
  assert.match(studySource, /Đã bán thành công/);
  assert.match(studySource, /title = "Đã mua thành công!"/);
  assert.match(studySource, /"Đã bán thành công!"/);
  assert.doesNotMatch(studySource, /sf-weekly-top-summary/);
  assert.doesNotMatch(studySource, /Tuần trước bạn chưa vào Top 3/);
  assert.match(studySource, /renderedAwardCount/);
  assert.match(studySource, /Tuần trước bạn không thuộc Top 3 nên không có quà thưởng/);
  assert.match(legacySource, /shop-purchase-success/);
  assert.match(legacySource, /taoPhaoHoa\(\)/);
});

test("pet shop only buys collectibles while farm market remains the pet sale location", () => {
  const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");
  const shopStart = source.indexOf("  function renderShop()");
  const shopEnd = source.indexOf("  async function redeemItem", shopStart);
  const farmMarketStart = source.indexOf('node("strong", "Quầy thẩm định & bán")');
  const farmMarketEnd = source.indexOf("  function animateFarmAction", farmMarketStart);
  assert.ok(shopStart >= 0 && shopEnd > shopStart);
  assert.ok(farmMarketStart >= 0 && farmMarketEnd > farmMarketStart);
  assert.doesNotMatch(source.slice(shopStart, shopEnd), /Bán 1 bản|pet-sell|sellPet/);
  assert.match(source.slice(shopStart, shopEnd), /owned \? "Đã mở khóa" : "Đổi kim cương"/);
  assert.match(source.slice(farmMarketStart, farmMarketEnd), /Bán · \+\$\{pet\.sellGems\}/);
  assert.match(source.slice(farmMarketStart, farmMarketEnd), /sell-farm-pet/);
});

test("backpack inventory is display-only and sales happen in the farm market", () => {
  const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");

  assert.match(source, /Cất ở ba lô · xem tại quầy thẩm định/);
  assert.match(source, /Nông sản trong ba lô/);
  const backpackProduceStart = source.indexOf("const produceSection = node(\"section\", undefined, \"sf-backpack-section\");");
  const backpackProduceEnd = source.indexOf("  function getFarmProduceCatalog", backpackProduceStart);
  assert.ok(backpackProduceStart >= 0 && backpackProduceEnd > backpackProduceStart);
  assert.doesNotMatch(source.slice(backpackProduceStart, backpackProduceEnd), /Bán tất cả|sell-produce/);
});

test("pasture has a stable pet pickup control instead of a fast moving target", () => {
  const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");
  const styles = require("node:fs").readFileSync(require("node:path").join(__dirname, "../style.css"), "utf8");

  assert.match(source, /sf-pasture-pet-controls/);
  assert.match(source, /sf-pasture-pet-store/);
  assert.match(source, /chip\.tabIndex = 0/);
  assert.match(source, /chip\.classList\.toggle\("is-actions-visible"\)/);
  assert.match(styles, /\.sf-pasture-pet-store \{[^}]*visibility: hidden/);
  assert.match(styles, /\.sf-pasture-pet-chip:hover \.sf-pasture-pet-store/);
  assert.match(styles, /\.sf-pasture-pet-chip:focus \.sf-pasture-pet-store/);
  assert.match(styles, /\.sf-pasture-pet-chip\.is-actions-visible \.sf-pasture-pet-store/);
  assert.match(source, /44 \+ index \* 2\.5/);
  assert.match(source, /Cất .* vào ba lô/);
});

test("garden pets can be picked back into the backpack from the pasture", () => {
  const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");

  assert.match(source, /roamingPet\.dataset\.instanceId\s*=\s*instance\.instanceId/);
  assert.match(source, /farmAction\("store-pet",\s*\{ instanceId: instance\.instanceId \}\)/);
  assert.match(source, /Mô tả: \$\{config\.ability\}/);
  assert.match(source, /Nội tại trong vườn: \$\{passiveDescription\}/);
  assert.match(source, /roamingPet\.addEventListener\("click", interactWithPet\)/);
  assert.match(source, /farmAction\("feed-pet",\s*\{ instanceId: instance\.instanceId \}\)/);
  assert.match(source, /farmAction\("store-pet",\s*\{ instanceId: instance\.instanceId \}\)/);
  assert.match(source, /operation === "place-pet" \|\| operation === "store-pet"/);
});

test("the incubator waits for an explicit hatch claim instead of collecting automatically", () => {
  const source = require("node:fs").readFileSync(require("node:path").join(__dirname, "../study-features.js"), "utf8");

  assert.equal(source.includes("autoCollectEggId"), false);
  assert.doesNotMatch(source, /remaining\s*===\s*0[^]*?void\s+farmAction\("collect-hatched-egg"\)/);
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

test("swapping a garden pet keeps the garden limit and pet collection intact", () => {
  const gardenPetIds = Array.from({ length: 10 }, (_, index) => `pet-${index + 1}`);
  const swapped = FARM_CATALOG.swapGardenPet(gardenPetIds, "pet-11", "pet-4");

  assert.equal(swapped.length, 10);
  assert.equal(new Set(swapped).size, 10);
  assert.deepEqual(swapped, ["pet-1", "pet-2", "pet-3", "pet-11", "pet-5", "pet-6", "pet-7", "pet-8", "pet-9", "pet-10"]);
  assert.deepEqual(gardenPetIds, Array.from({ length: 10 }, (_, index) => `pet-${index + 1}`));
  assert.throws(() => FARM_CATALOG.swapGardenPet(swapped, "pet-1", "pet-4"), /đã ở trong vườn/);
  assert.throws(() => FARM_CATALOG.swapGardenPet(swapped, "pet-12", "missing-pet"), /không còn ở trong vườn/);
});