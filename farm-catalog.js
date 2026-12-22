(function (root, factory) {
  const catalog = factory();
  if (typeof module === "object" && module.exports) module.exports = catalog;
  if (root) root.StudyMapFarmCatalog = catalog;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const RARITIES = {
    common: { label: "Phổ thông", color: "#7d9b78", eggCost: 10, hatchMs: 60 * 1000, sellGems: 2 },
    uncommon: { label: "Không phổ biến", color: "#55a878", eggCost: 35, hatchMs: 5 * 60 * 1000, sellGems: 5 },
    rare: { label: "Hiếm", color: "#4b8fd1", eggCost: 120, hatchMs: 15 * 60 * 1000, sellGems: 12 },
    legendary: { label: "Huyền thoại", color: "#dc9a37", eggCost: 400, hatchMs: 30 * 60 * 1000, sellGems: 30 },
    mythical: { label: "Thần thoại", color: "#9b68cf", eggCost: 1200, hatchMs: 60 * 60 * 1000, sellGems: 75 },
    divine: { label: "Thần thánh", color: "#d85d9b", eggCost: 3500, hatchMs: 2 * 60 * 60 * 1000, sellGems: 200 },
    prismatic: { label: "Prismatic", color: "#49b8bb", sellGems: 500 },
    transcendent: { label: "Transcendent", color: "#d95161", sellGems: 1000 }
  };
  const SEED_PRICES_BY_RARITY = {
    common: { buy: 5, sell: 1 },
    uncommon: { buy: 8, sell: 1 },
    rare: { buy: 14, sell: 2 },
    legendary: { buy: 22, sell: 4 },
    mythical: { buy: 38, sell: 6 },
    divine: { buy: 65, sell: 10 },
    prismatic: { buy: 110, sell: 18 },
    transcendent: { buy: 180, sell: 30 }
  };
  const BULK_HARVEST_COST = 10;
  const PET_MAX_LEVEL = 20;
  const PET_XP_PER_LEVEL = 100;
  const PET_HUNGER_PER_HOUR = 5;
  const PET_FEED_RESTORE = 40;
  const PET_FEED_GEM_COST = 10;
  const PET_FEED_PURCHASE_AMOUNT = 5;
  const PET_PASSIVE_RARITY_POWER = Object.freeze({
    common: 0.02,
    uncommon: 0.03,
    rare: 0.045,
    legendary: 0.065,
    mythical: 0.09,
    divine: 0.12,
    prismatic: 0.15,
    transcendent: 0.2
  });
  const PET_PASSIVE_CAPS = Object.freeze({
    growthReduction: 0.5,
    saleBonus: 0.5,
    extraHarvestChance: 0.5,
    seedReturnChance: 0.5,
    hatchReduction: 0.5,
    experienceBonus: 2,
    bonusGemChance: 0.25
  });
  const PET_PASSIVE_EFFECTS = Object.freeze({
    growth: { key: "growthReduction", multiplier: 0.6 },
    value: { key: "saleBonus", multiplier: 1 },
    yield: { key: "extraHarvestChance", multiplier: 0.75 },
    seed: { key: "seedReturnChance", multiplier: 0.6 },
    hatch: { key: "hatchReduction", multiplier: 0.75 },
    xp: { key: "experienceBonus", multiplier: 2 },
    gems: { key: "bonusGemChance", multiplier: 0.5 }
  });
  const PET_PASSIVE_TRIGGERS = Object.freeze({
    growth: ["plant", "harvest"],
    value: ["sell"],
    yield: ["harvest"],
    seed: ["harvest"],
    hatch: ["hatch"],
    xp: ["harvest"],
    gems: ["harvest"]
  });
  const PET_PASSIVE_WEATHER = Object.freeze({
    firefly: ["fog"],
    bat: ["fog", "dusk"],
    kiwi: ["dusk"],
    "night-owl": ["dusk"],
    "moon-moth": ["dusk"]
  });
  const PET_PASSIVE_COOLDOWN_MS = Object.freeze({
    common: 60 * 1000,
    uncommon: 55 * 1000,
    rare: 50 * 1000,
    legendary: 45 * 1000,
    mythical: 40 * 1000,
    divine: 35 * 1000,
    prismatic: 30 * 1000,
    transcendent: 25 * 1000
  });
  const FARM_WEATHER = Object.freeze({
    sunny: {
      icon: "☀️",
      label: "Nắng ấm",
      summary: "cây lớn nhanh hơn",
      effects: { growthReduction: 0.1 }
    },
    rain: {
      icon: "🌧️",
      label: "Mưa tưới",
      summary: "tự tưới cây, cây lớn nhanh hơn",
      autoWater: true,
      effects: { growthReduction: 0.12 }
    },
    breeze: {
      icon: "🍃",
      label: "Gió mát",
      summary: "tăng cơ hội thêm nông sản",
      effects: { growthReduction: 0.08, extraHarvestChance: 0.04 }
    },
    fog: {
      icon: "🌫️",
      label: "Sương sớm",
      summary: "tăng cơ hội nhận lại hạt",
      effects: { seedReturnChance: 0.03 }
    },
    dusk: {
      icon: "🌆",
      label: "Chiều tà",
      summary: "tăng kinh nghiệm pet",
      effects: { experienceBonus: 0.15 }
    }
  });

  const seedRows = [
    ["carrot", "Cà rốt", "🥕", "common", 10, "single", "10", "Cây cơ bản, lớn nhanh; Bunny yêu thích."],
    ["strawberry", "Dâu tây", "🍓", "common", 50, "multiple", "50", "Cây bụi cho thu hoạch nhiều lần."],
    ["blueberry", "Việt quất", "🍇", "uncommon", 400, "multiple", "400", "Cây họ Berry, cho nhiều quả nhỏ."],
    ["orange-tulip", "Tulip cam", "🌷", "uncommon", 600, "single", "600", "Hoa trang trí có giá trị tốt ở đầu game."],
    ["buttercup", "Hoa mao lương", "🌼", "uncommon", 600, "single", "600", "Hoa dại vàng, dùng trong nhiệm vụ."],
    ["tomato", "Cà chua", "🍅", "rare", 800, "multiple", "800", "Cây thân leo, cho thu hoạch ổn định."],
    ["daffodil", "Hoa thủy tiên", "🌼", "rare", 1000, "single", "1.000", "Hoa đơn mùa có giá trị cao hơn Tulip."],
    ["corn", "Ngô", "🌽", "rare", 1300, "multiple", "1.300", "Cây thân cao, thường dùng trong nhiệm vụ."],
    ["watermelon", "Dưa hấu", "🍉", "legendary", 2500, "single", "2.500", "Quả lớn, có thể phát triển khổng lồ."],
    ["pumpkin", "Bí ngô", "🎃", "legendary", 3000, "single", "3.000", "Nông sản lớn, dùng cho chế tạo."],
    ["apple", "Táo", "🍎", "legendary", 3250, "multiple", "3.250", "Cây ăn quả cho nhiều quả mỗi đợt."],
    ["bamboo", "Tre", "🎋", "legendary", 4000, "single", "4.000", "Cây cao, thức ăn ưa thích của Panda."],
    ["coconut", "Dừa", "🥥", "mythical", 6000, "multiple", "6.000", "Cây nhiệt đới, quả nặng."],
    ["cactus", "Xương rồng", "🌵", "mythical", 15000, "multiple", "15.000", "Cây họ gai, được Hedgehog hỗ trợ."],
    ["dragon-fruit", "Thanh long", "🐉", "mythical", 50000, "multiple", "50.000", "Cây nhiệt đới giá trị cao."],
    ["mango", "Xoài", "🥭", "mythical", 100000, "multiple", "100.000", "Cây thân gỗ sai quả."],
    ["mushroom", "Nấm", "🍄", "divine", 150000, "single", "150.000", "Nấm quý có giá trị gốc cao."],
    ["grape", "Nho", "🍇", "divine", 850000, "multiple", "850.000", "Giàn nho cho quả giá trị cao."],
    ["pepper", "Ớt chuông", "🫑", "divine", 1000000, "multiple", "1.000.000", "Cây bụi nhiều màu, năng suất cao."],
    ["cacao", "Ca cao", "🍫", "divine", 2500000, "multiple", "2.500.000", "Cây thân gỗ quý hiếm."],
    ["beanstalk", "Cây đậu thần", "🌱", "prismatic", 10000000, "multiple", "10.000.000", "Cây khổng lồ vươn cao."],
    ["ember-lily", "Hoa huệ lửa", "🔥", "prismatic", 15000000, "multiple", "15.000.000", "Hoa phát sáng như lửa."],
    ["sugar-apple", "Mãng cầu", "🍈", "prismatic", 25000000, "multiple", "25.000.000", "Cây ăn quả có vẻ ngoài như pha lê."],
    ["burning-bud", "Nụ hoa rực cháy", "🌺", "prismatic", 50000000, "multiple", "50.000.000", "Nụ hoa với hiệu ứng lửa."],
    ["giant-pinecone", "Thông khổng lồ", "🌲", "prismatic", 55000000, "multiple", "55.000.000", "Cây thông cho quả thông lớn."],
    ["elder-strawberry", "Dâu cổ thụ", "🍓", "prismatic", 70000000, "multiple", "70.000.000", "Giống Dâu tây năng suất cao."],
    ["romanesco", "Súp lơ san hô", "🥦", "prismatic", 88000000, "multiple", "88.000.000", "Cây có cấu trúc xoắn ốc."],
    ["crimson-thorn", "Gai đỏ thẫm", "🥀", "transcendent", 10000000000, "multiple", "10.000.000.000", "Hạt bậc Transcendent dành cho vườn lâu năm."],
    ["great-pumpkin", "Đại bí ngô", "🎃", "transcendent", 15000000000, "multiple", "15.000.000.000", "Có thể tạo đột biến Ghostly."],
    ["zebrazinkle", "Cây ngựa vằn", "🦓", "transcendent", 20000000000, "multiple", "20.000.000.000", "Cây sọc trắng đen bậc cao."],
    ["trinity-fruit", "Quả Tam Hợp", "🍍", "transcendent", 100000000000, "multiple", "100.000.000.000", "Có thể ban đột biến Safari ngẫu nhiên."],
    ["cosmic-peach", "Đào Ngân Hà", "🌌", "transcendent", 12000000000, "multiple", "Sự kiện", "Đào phát sáng với những đốm sao li ti."],
    ["aurora-orchid", "Lan Cực Quang", "🌠", "transcendent", 18000000000, "multiple", "Sự kiện", "Cánh hoa đổi màu như dải cực quang."],
    ["thunder-melon", "Dưa Sấm", "⚡", "transcendent", 22000000000, "multiple", "Sự kiện", "Quả dưa mang sắc vàng và năng lượng sấm."],
    ["nebula-berry", "Việt Quất Tinh Vân", "🪐", "transcendent", 28000000000, "multiple", "Sự kiện", "Chùm quả tím lấp lánh như tinh vân."],
    ["crystal-lotus", "Sen Pha Lê", "💎", "prismatic", 38000000, "multiple", "Sự kiện", "Hoa sen trong veo, tỏa ánh sáng dịu."],
    ["moonberry", "Nguyệt Quả", "🌙", "prismatic", 45000000, "multiple", "Sự kiện", "Quả mọng phát sáng vào ban đêm."],
    ["sky-fern", "Dương Xỉ Mây", "☁️", "prismatic", 60000000, "multiple", "Sự kiện", "Tán lá mềm nhẹ như những cụm mây."],
    ["aurora-berry", "Mâm Xôi Cực Quang", "🌈", "prismatic", 72000000, "multiple", "Sự kiện", "Quả mọng đổi sắc theo ánh sáng."],
    ["lotus", "Hoa Sen", "🪷", "divine", 2800000, "multiple", "2.800.000", "Hoa nước thanh khiết, cho nhiều đợt thu hoạch."],
    ["lavender", "Oải Hương", "💜", "divine", 1200000, "multiple", "1.200.000", "Cụm hoa thơm dịu, thường xuất hiện trong vườn mát."],
    ["yuzu", "Thanh Yên", "🍋", "divine", 4000000, "multiple", "4.000.000", "Cây họ cam quýt cho quả thơm và chua nhẹ."],
    ["saffron-crocus", "Hoa Nghệ Tây", "🌷", "divine", 5000000, "single", "5.000.000", "Hoa quý với nhụy đỏ cam nổi bật."],
    ["weeping-branch", "Cành than khóc", "🌿", "divine", 25000000, "multiple", "Sự kiện", "Có thể tạo đột biến Desolate."],
    ["bonanza-bloom", "Hoa Bonanza", "🌸", "divine", 25000000, "multiple", "Sự kiện", "Hỗ trợ giảm thời gian ấp trứng."],
    ["firework-fern", "Dương xỉ pháo hoa", "🎆", "divine", 25000000, "multiple", "Sự kiện", "Pháo hoa giúp cây quanh đó lớn nhanh."],
    ["peppermint-pine", "Thông bạc hà", "🎄", "divine", 25000000, "multiple", "Sự kiện", "Cây chủ đề Giáng Sinh hỗ trợ trứng."],
    ["silver-carrot", "Cà rốt bạc", "🥕", "divine", 1000000, "single", "Gói hạt bạc", "Phiên bản bạc có giá trị cao hơn."],
    ["silver-beanstalk", "Đậu thần bạc", "🌱", "divine", 10000000, "multiple", "Gói hạt bạc", "Phiên bản bạc có giá trị cao hơn."],
    ["silver-romanesco", "Romanesco bạc", "🥦", "divine", 88000000, "multiple", "Gói hạt bạc", "Phiên bản bạc có giá trị cao hơn."],
    ["sunflower", "Hướng dương", "🌻", "divine", 1000000, "single", "Flower Seed Pack", "Hạt hiếm trong gói hoa."],
    ["firewell", "Firewell", "🌺", "divine", 1000000, "single", "Fall Seed Pack", "Hạt hiếm trong gói mùa thu."],
    ["multitrap", "Multitrap", "🌱", "divine", 1000000, "single", "Prime Seed Pack", "Hạt hiếm trong gói Prime."],
    ["wispwing", "Wispwing", "✨", "divine", 1000000, "single", "Enchanted Seed Pack", "Hạt hiếm trong gói phép thuật."],
    ["frostwing", "Frostwing", "❄️", "divine", 1000000, "single", "Holiday Seed Pack", "Hạt hiếm trong gói lễ hội."]
  ];

  const seeds = seedRows.map(([id, name, icon, rarity, sheckles, harvest, source, description], index) => ({
    id, name, icon, rarity, sheckles, harvest, source, description,
    price: SEED_PRICES_BY_RARITY[rarity]?.buy || 1,
    sellGems: SEED_PRICES_BY_RARITY[rarity]?.sell || 1,
    harvestLimit: harvest === "multiple" ? 2 : 1,
    growMs: ({ common: 45, uncommon: 90, rare: 180, legendary: 300, mythical: 480, divine: 720, prismatic: 900, transcendent: 1200 }[rarity] || 720) * 1000,
    regrowMs: 4 * 60 * 1000,
    sell: Math.max(1, Math.floor(Math.max(1, Math.ceil(sheckles / 1000000)) * (harvest === "multiple" ? 0.12 : 0.18))),
    effectHue: Math.round(index * 137.508 % 360),
    effectDuration: `${2.8 + (index % 9) * 0.37}s`
  }));

  function isCropExhausted(crop, seed) {
    return !crop || !seed || Math.max(0, Math.floor(Number(crop.harvestCount) || 0)) >= seed.harvestLimit;
  }

  function swapGardenPet(gardenPetIds, incomingInstanceId, outgoingInstanceId) {
    if (!Array.isArray(gardenPetIds)) throw new Error("Danh sách pet trong vườn không hợp lệ.");
    if (!incomingInstanceId || gardenPetIds.includes(incomingInstanceId)) {
      throw new Error("Pet muốn thả vào vườn đã ở trong vườn hoặc không hợp lệ.");
    }
    const outgoingIndex = gardenPetIds.indexOf(outgoingInstanceId);
    if (outgoingIndex < 0) throw new Error("Pet được chọn để cất không còn ở trong vườn.");
    const nextGardenPetIds = gardenPetIds.slice();
    nextGardenPetIds[outgoingIndex] = incomingInstanceId;
    return nextGardenPetIds;
  }

  function getGardenPetEffects(state = {}, trigger = "", now = Date.now()) {
    const effects = Object.fromEntries(Object.keys(PET_PASSIVE_CAPS).map((key) => [key, 0]));
    const petsByInstanceId = new Map((Array.isArray(state.pets) ? state.pets : [])
      .filter((pet) => pet && typeof pet.instanceId === "string")
      .map((pet) => [pet.instanceId, pet]));
    const petsById = new Map(pets.map((pet) => [pet.id, pet]));
    const cooldowns = state.petCooldowns && typeof state.petCooldowns === "object"
      ? state.petCooldowns : {};

    for (const instanceId of Array.isArray(state.gardenPetIds) ? state.gardenPetIds : []) {
      const instance = petsByInstanceId.get(instanceId);
      const pet = instance && petsById.get(instance.kind);
      const passive = pet && PET_PASSIVE_EFFECTS[pet.effect];
      const rarityPower = pet && PET_PASSIVE_RARITY_POWER[pet.rarity];
      const triggers = pet && PET_PASSIVE_TRIGGERS[pet.effect];
      if (trigger && (!triggers?.includes(trigger) || Number(cooldowns[instanceId]) > now)) continue;
      if (!isPetPassiveWeatherActive(pet, state.weather)) continue;
      if (!passive || !rarityPower) continue;
      effects[passive.key] = Math.min(
        PET_PASSIVE_CAPS[passive.key],
        effects[passive.key] + rarityPower * passive.multiplier * getPetEffectiveness(instance)
      );
    }

    return effects;
  }

  function getFarmWeatherEffects(weather) {
    const effects = FARM_WEATHER[weather]?.effects || {};
    return { ...effects };
  }

  function getFarmWeatherConfig(weather) {
    return FARM_WEATHER[weather] || FARM_WEATHER.sunny;
  }

  function combineFarmEffects(...effectSets) {
    const effects = Object.fromEntries(Object.keys(PET_PASSIVE_CAPS).map((key) => [key, 0]));
    for (const effectSet of effectSets) {
      for (const key of Object.keys(effects)) {
        effects[key] = Math.min(
          PET_PASSIVE_CAPS[key],
          effects[key] + Math.max(0, Number(effectSet?.[key]) || 0)
        );
      }
    }
    return effects;
  }

  function applyFarmWeather(state, now = Date.now()) {
    const weather = getFarmWeatherConfig(state.weather);
    if (!weather.autoWater || !Array.isArray(state.plots)) return false;
    const wateredAt = Math.max(1, Number(state.weatherAt) || Number(now) || 1);
    let changed = false;
    state.plots = state.plots.map((crop) => {
      if (!crop || Number(crop.wateredAt) > 0) return crop;
      const seed = seeds.find((item) => item.id === crop.seedId);
      if (isCropExhausted(crop, seed)) return crop;
      changed = true;
      return { ...crop, wateredAt };
    });
    return changed;
  }

  function activateGardenPetEffects(state = {}, trigger, now = Date.now()) {
    const effects = getGardenPetEffects(state, trigger, now);
    if (!trigger) return effects;
    const petsByInstanceId = new Map((Array.isArray(state.pets) ? state.pets : [])
      .filter((pet) => pet && typeof pet.instanceId === "string")
      .map((pet) => [pet.instanceId, pet]));
    const petsById = new Map(pets.map((pet) => [pet.id, pet]));
    const cooldowns = state.petCooldowns && typeof state.petCooldowns === "object"
      ? { ...state.petCooldowns } : {};

    for (const instanceId of Array.isArray(state.gardenPetIds) ? state.gardenPetIds : []) {
      const instance = petsByInstanceId.get(instanceId);
      const pet = instance && petsById.get(instance.kind);
      const triggers = pet && PET_PASSIVE_TRIGGERS[pet.effect];
      const baseCooldownMs = pet && PET_PASSIVE_COOLDOWN_MS[pet.rarity];
      if (!triggers?.includes(trigger) || !baseCooldownMs || Number(cooldowns[instanceId]) > now) continue;
      if (!isPetPassiveWeatherActive(pet, state.weather)) continue;
      cooldowns[instanceId] = now + getPetPassiveCooldownMs(pet, instance);
    }

    state.petCooldowns = cooldowns;
    return effects;
  }

  function getPetLevelProgress(experience) {
    const totalExperience = Math.max(0, Math.floor(Number(experience) || 0));
    let level = 1;
    let experienceAtLevel = 0;
    while (level < PET_MAX_LEVEL) {
      const experienceToNextLevel = level * PET_XP_PER_LEVEL;
      if (totalExperience - experienceAtLevel < experienceToNextLevel) {
        return {
          level,
          experience: totalExperience - experienceAtLevel,
          experienceToNextLevel,
          totalExperience,
          maxLevel: PET_MAX_LEVEL
        };
      }
      experienceAtLevel += experienceToNextLevel;
      level += 1;
    }
    return {
      level: PET_MAX_LEVEL,
      experience: 0,
      experienceToNextLevel: 0,
      totalExperience,
      maxLevel: PET_MAX_LEVEL
    };
  }

  function getPetEffectiveness(instance) {
    const level = getPetLevelProgress(instance?.experience).level;
    const levelFactor = 0.55 + 0.45 * (level - 1) / (PET_MAX_LEVEL - 1);
    const savedHunger = Number(instance?.hunger);
    const hunger = Number.isFinite(savedHunger) ? Math.max(0, Math.min(100, savedHunger)) : 100;
    const hungerFactor = 0.6 + 0.4 * hunger / 100;
    return levelFactor * hungerFactor;
  }

  function getPetPassiveCooldownMs(pet, instance = {}) {
    const baseCooldownMs = PET_PASSIVE_COOLDOWN_MS[pet?.rarity] || 0;
    if (!baseCooldownMs) return 0;
    const level = getPetLevelProgress(instance.experience).level;
    const levelPenalty = (PET_MAX_LEVEL - level) / (PET_MAX_LEVEL - 1);
    const savedHunger = Number(instance.hunger);
    const hungerPenalty = Number.isFinite(savedHunger)
      ? 1 - Math.max(0, Math.min(100, savedHunger)) / 100
      : 0;
    return Math.round(baseCooldownMs * (1 + levelPenalty * 0.5 + hungerPenalty * 0.5));
  }

  function getPetPassiveTriggerLabel(pet) {
    const trigger = PET_PASSIVE_TRIGGERS[pet?.effect]?.[0];
    const triggerLabel = ({
      plant: "khi trồng cây",
      sell: "khi bán nông sản",
      harvest: "khi thu hoạch",
      hatch: "khi ấp trứng"
    })[trigger] || "khi hoạt động trong vườn";
    const weatherLabel = getPetPassiveWeatherLabel(pet);
    return weatherLabel ? `${triggerLabel}, chỉ khi ${weatherLabel}` : triggerLabel;
  }

  function getPetPassiveWeatherLabel(pet) {
    return (PET_PASSIVE_WEATHER[pet?.id] || [])
      .map((weather) => getFarmWeatherConfig(weather).label)
      .join(" hoặc ");
  }

  function isPetPassiveWeatherActive(pet, weather) {
    const requiredWeather = PET_PASSIVE_WEATHER[pet?.id];
    return !requiredWeather || requiredWeather.includes(weather);
  }

  function getPetPassiveValue(pet) {
    const passive = pet && PET_PASSIVE_EFFECTS[pet.effect];
    const rarityPower = pet && PET_PASSIVE_RARITY_POWER[pet.rarity];
    return passive && rarityPower ? rarityPower * passive.multiplier : 0;
  }

  function getPetPassiveDescription(pet) {
    const passive = pet && PET_PASSIVE_EFFECTS[pet.effect];
    const value = getPetPassiveValue(pet);
    if (!passive || !value) return "Nội tại chưa được xác định.";
    const percent = `${Number((value * 100).toFixed(1))}%`;
    const cooldown = Math.round(getPetPassiveCooldownMs(pet) / 1000);
    const trigger = getPetPassiveTriggerLabel(pet);
    const descriptions = {
      growth: `${trigger}, giảm thời gian cây lớn tối đa ${percent}. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`,
      value: `${trigger}, tăng kim cương bán được tối đa ${percent}. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`,
      yield: `${trigger}, có tối đa ${percent} cơ hội nhận thêm nông sản. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`,
      seed: `${trigger}, có tối đa ${percent} cơ hội nhận lại hạt giống. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`,
      hatch: `${trigger}, rút ngắn thời gian ấp tối đa ${percent}. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`,
      xp: `${trigger}, tăng tối đa ${percent} XP cho pet trong vườn. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`,
      gems: `${trigger}, có tối đa ${percent} cơ hội nhận thêm 1 kim cương. Hiệu lực tăng theo cấp và độ no; hồi chiêu ${cooldown} giây ở cấp tối đa.`
    };
    return descriptions[pet.effect] || "Nội tại chưa được xác định.";
  }

  function advancePetHunger(state, now = Date.now()) {
    if (!Array.isArray(state.pets)) return false;
    const gardenPetIds = new Set(Array.isArray(state.gardenPetIds) ? state.gardenPetIds : []);
    let changed = false;
    state.pets = state.pets.map((pet) => {
      if (!pet || typeof pet.instanceId !== "string" || !gardenPetIds.has(pet.instanceId)) return pet;
      const lastFedAt = Number(pet.lastFedAt);
      if (!Number.isFinite(lastFedAt) || lastFedAt <= 0 || lastFedAt > now) {
        changed = true;
        const savedHunger = Number(pet.hunger);
        const hunger = Number.isFinite(savedHunger) ? Math.max(0, Math.min(100, savedHunger)) : 100;
        return { ...pet, hunger, lastFedAt: now };
      }
      const elapsedHours = Math.floor((now - lastFedAt) / 3_600_000);
      if (!elapsedHours) return pet;
      changed = true;
      return {
        ...pet,
        hunger: Math.max(0, Math.min(100, Number(pet.hunger) || 0) - elapsedHours * PET_HUNGER_PER_HOUR),
        lastFedAt: lastFedAt + elapsedHours * 3_600_000
      };
    });
    return changed;
  }

  function feedGardenPets(state, instanceIds, now = Date.now()) {
    const requestedIds = [...new Set(Array.isArray(instanceIds) ? instanceIds : [])];
    if (!requestedIds.length) return { error: "empty" };
    const gardenIds = new Set(Array.isArray(state.gardenPetIds) ? state.gardenPetIds : []);
    const petsById = new Map((Array.isArray(state.pets) ? state.pets : [])
      .filter((pet) => pet && typeof pet.instanceId === "string")
      .map((pet) => [pet.instanceId, pet]));
    const selectedPets = requestedIds.map((id) => petsById.get(id));
    if (selectedPets.some((pet, index) => !pet || !gardenIds.has(requestedIds[index]))) {
      return { error: "not-garden" };
    }
    const hungryIds = new Set(selectedPets.filter((pet) => pet.hunger < 100).map((pet) => pet.instanceId));
    if (!hungryIds.size) return { error: "already-full" };
    if (Number(state.petFood) < hungryIds.size) return { error: "not-enough-food", required: hungryIds.size };
    state.petFood -= hungryIds.size;
    state.pets = state.pets.map((pet) => hungryIds.has(pet.instanceId)
      ? { ...pet, hunger: Math.min(100, pet.hunger + PET_FEED_RESTORE), lastFedAt: now }
      : pet);
    return { fedCount: hungryIds.size, foodRemaining: state.petFood };
  }

  function getCropGrowMs(baseDuration, effects = {}) {
    const duration = Math.max(1, Number(baseDuration) || 1);
    const reduction = Math.max(0, Math.min(0.5, Number(effects.growthReduction) || 0));
    return Math.max(30_000, Math.floor(duration * (1 - reduction)));
  }

  function getHatchDurationMs(baseDuration, effects = {}) {
    const duration = Math.max(1, Number(baseDuration) || 1);
    const reduction = Math.max(0, Math.min(0.5, Number(effects.hatchReduction) || 0));
    return Math.max(30_000, Math.floor(duration * (1 - reduction)));
  }

  function getSaleGems(baseValue, effects = {}) {
    const value = Math.max(0, Math.floor(Number(baseValue) || 0));
    if (!value) return 0;
    const bonus = Math.max(0, Math.min(PET_PASSIVE_CAPS.saleBonus, Number(effects.saleBonus) || 0));
    return Math.max(value, Math.floor(value * (1 + bonus)));
  }

  function applyHarvestPassives(state, seedId, effects = {}, random = Math.random) {
    const result = {
      extraProduce: 0,
      seedReturned: false,
      experienceGranted: 0,
      bonusGem: false
    };
    const extraHarvestChance = Math.max(0, Math.min(
      PET_PASSIVE_CAPS.extraHarvestChance,
      Number(effects.extraHarvestChance) || 0
    ));
    if (random() < extraHarvestChance && (Number(state.produce?.[seedId]) || 0) < 999) {
      state.produce[seedId] = (Number(state.produce[seedId]) || 0) + 1;
      result.extraProduce = 1;
    }

    const seedReturnChance = Math.max(0, Math.min(
      PET_PASSIVE_CAPS.seedReturnChance,
      Number(effects.seedReturnChance) || 0
    ));
    if (random() < seedReturnChance && (Number(state.seeds?.[seedId]) || 0) < 99) {
      state.seeds[seedId] = (Number(state.seeds[seedId]) || 0) + 1;
      result.seedReturned = true;
    }

    const gardenIds = new Set(Array.isArray(state.gardenPetIds) ? state.gardenPetIds : []);
    const experienceBonus = Math.max(0, Math.min(
      PET_PASSIVE_CAPS.experienceBonus,
      Number(effects.experienceBonus) || 0
    ));
    state.pets = (Array.isArray(state.pets) ? state.pets : []).map((pet) => {
      if (!gardenIds.has(pet.instanceId)) return pet;
      const totalExperience = 10 * (1 + experienceBonus) + Math.max(
        0,
        Math.min(0.999999, Number(pet.experienceRemainder) || 0)
      );
      const experience = Math.floor(totalExperience);
      const experienceRemainder = totalExperience - experience;
      result.experienceGranted += experience;
      return {
        ...pet,
        experience: Math.min(1_000_000_000, (Number(pet.experience) || 0) + experience),
        experienceRemainder: experienceRemainder < 1e-9 ? 0 : experienceRemainder
      };
    });

    const bonusGemChance = Math.max(0, Math.min(
      PET_PASSIVE_CAPS.bonusGemChance,
      Number(effects.bonusGemChance) || 0
    ));
    result.bonusGem = random() < bonusGemChance;
    return result;
  }

  function canHarvestCrop(crop, seed, now, produce) {
    return !isCropExhausted(crop, seed)
      && Number(now) - Number(crop.plantedAt) >= (Number(crop.growMs) || seed.growMs)
      && Number(crop.wateredAt) > 0
      && (!produce || (Number(produce[seed.id]) || 0) < 999);
  }

  function nextCropAfterHarvest(crop, seed, now, regrowMs = seed?.regrowMs) {
    if (!crop || !seed || isCropExhausted(crop, seed)) return crop;
    if (seed.harvest !== "multiple") return null;
    const harvestCount = Math.max(0, Math.floor(Number(crop.harvestCount) || 0)) + 1;
    if (harvestCount >= seed.harvestLimit) {
      return { ...crop, plantedAt: now, wateredAt: 0, lastHarvestAt: now, harvestCount: 0, growMs: regrowMs };
    }
    return { ...crop, plantedAt: now, wateredAt: 0, lastHarvestAt: now, harvestCount };
  }

  function harvestReadyCrops(plots, produce, now, options = {}) {
    const nextPlots = plots.slice();
    const nextProduce = { ...produce };
    const farmState = {
      produce: nextProduce,
      seeds: { ...(options.seeds || {}) },
      pets: Array.isArray(options.pets) ? options.pets.map((pet) => ({ ...pet })) : [],
      gardenPetIds: Array.isArray(options.gardenPetIds) ? options.gardenPetIds : []
    };
    let harvestedCount = 0;
    let bonusGems = 0;
    let extraProduce = 0;
    let seedsReturned = 0;
    let experienceGranted = 0;
    const random = typeof options.random === "function" ? options.random : Math.random;
    nextPlots.forEach((crop, slot) => {
      const seed = seeds.find((item) => item.id === crop?.seedId);
      if (!canHarvestCrop(crop, seed, now, nextProduce)) return;
      nextProduce[seed.id] = Math.min(999, (Number(nextProduce[seed.id]) || 0) + 1);
      if (options.effects) {
        const rewards = applyHarvestPassives(farmState, seed.id, options.effects, random);
        extraProduce += rewards.extraProduce;
        seedsReturned += Number(rewards.seedReturned);
        experienceGranted += rewards.experienceGranted;
        bonusGems += Number(rewards.bonusGem);
      }
      const regrowMs = options.effects
        ? getCropGrowMs(seed.regrowMs, options.effects)
        : seed.regrowMs;
      nextPlots[slot] = nextCropAfterHarvest(crop, seed, now, regrowMs);
      harvestedCount += 1;
    });
    return {
      plots: nextPlots,
      produce: nextProduce,
      seeds: farmState.seeds,
      pets: farmState.pets,
      harvestedCount,
      extraProduce,
      seedsReturned,
      experienceGranted,
      bonusGems
    };
  }

  const petRows = {
    common: [
      ["dog", "Dog", "🐶", "Mỗi phút có cơ hội đào được hạt giống ngẫu nhiên.", "seed"],
      ["golden-lab", "Golden Lab", "🐕", "Có cơ hội đào được hạt giống ngẫu nhiên tốt hơn.", "seed"],
      ["bunny", "Bunny", "🐰", "Tự ăn Cà rốt và tăng giá trị thu hoạch.", "value"],
      ["starfish", "Starfish", "⭐", "Tự nhận thêm kinh nghiệm theo thời gian.", "xp"],
      ["crab", "Crab", "🦀", "Hỗ trợ tương tác với cây trồng gần bờ biển.", "yield"],
      ["seagull", "Seagull", "🕊️", "Tăng nhẹ cơ hội nhận thêm vật phẩm.", "yield"],
      ["cardinal", "Cardinal", "🐦", "Hỗ trợ cây hoa và cây phép thuật phát triển.", "growth"],
      ["chipmunk", "Chipmunk", "🐿️", "Hỗ trợ tìm quả nhỏ trong vườn.", "seed"],
      ["robin", "Robin", "🐦", "Giảm nhẹ thời gian sinh trưởng.", "growth"],
      ["farmer-chipmunk", "Farmer Chipmunk", "👨‍🌾", "Hỗ trợ chăm cây và năng suất.", "yield"],
      ["pumpkin-rat", "Pumpkin Rat", "🐀", "Tương tác với cây họ bí.", "value"],
      ["raptor", "Raptor", "🦖", "Có cơ hội nhận thêm nông sản khi thu hoạch.", "yield"]
    ],
    uncommon: [
      ["firefly", "Đom đóm ngọc", "✨", "Tỏa ánh sáng dịu trong khu vườn.", "growth", true],
      ["cloud-rabbit", "Thỏ mây", "☁️🐇", "Nhẹ nhàng bay qua những luống cây.", "growth", true],
      ["black-bunny", "Black Bunny", "🐇", "Tăng giá trị thu hoạch Cà rốt.", "value"],
      ["cat", "Cat", "🐱", "Khi nghỉ ngơi, giúp quả mới mọc to hơn.", "value"],
      ["chicken", "Chicken", "🐔", "Tăng tốc độ ấp trứng.", "hatch"],
      ["deer", "Deer", "🦌", "Có cơ hội giữ lại quả Berry sau khi hái.", "yield"],
      ["bee", "Bee", "🐝", "Thụ phấn cây gần đó, tăng giá trị nông sản.", "value"],
      ["hyrax", "Hyrax", "🐾", "Có cơ hội tìm hạt Fissure Berry.", "seed"],
      ["blue-jay", "Blue Jay", "🐦", "Tăng nhẹ tốc độ phát triển cây.", "growth"],
      ["bat", "Bat", "🦇", "Hỗ trợ đột biến ban đêm và sương mù.", "value"],
      ["goat", "Goat", "🐐", "Ăn cỏ và tạo phần thưởng nhỏ.", "gems"],
      ["triceratops", "Triceratops", "🦕", "Có cơ hội giữ lại hạt giống sau thu hoạch.", "seed"]
    ],
    rare: [
      ["koi", "Cá Koi ánh trăng", "🐟", "Vảy cá lấp lánh như ánh trăng trên mặt nước.", "value", true],
      ["red-panda", "Gấu trúc đỏ", "🦝", "Bạn đồng hành tinh nghịch của khu vườn.", "yield", true],
      ["moon-moth", "Bướm đêm ánh trăng", "🌙🦋", "Đôi cánh phát sáng trong đêm.", "growth", true],
      ["orange-tabby", "Orange Tabby", "🐈", "Khi nghỉ, giúp quả mới mọc lớn hơn.", "value"],
      ["spotted-deer", "Spotted Deer", "🦌", "Tăng cơ hội giữ quả Berry sau thu hoạch.", "yield"],
      ["pig", "Pig", "🐖", "Tăng cơ hội xuất hiện biến thể quả.", "value"],
      ["rooster", "Rooster", "🐓", "Tăng tốc độ ấp trứng.", "hatch"],
      ["monkey", "Monkey", "🐒", "Có cơ hội hoàn lại nông sản vừa hái.", "yield"],
      ["hedgehog", "Hedgehog", "🦔", "Giúp cây họ gai phát triển to hơn.", "value"],
      ["kiwi", "Kiwi", "🥝", "Hỗ trợ cây phát triển vào ban đêm.", "growth"],
      ["honey-bee", "Honey Bee", "🐝", "Định kỳ thụ phấn cho một quả.", "value"],
      ["wasp", "Wasp", "🐝", "Thụ phấn và giảm hồi chiêu kỹ năng Pet.", "growth"],
      ["tarantula-hawk", "Tarantula Hawk", "🕷️", "Thụ phấn và có cơ hội giữ lại hoa.", "yield"],
      ["flamingo", "Flamingo", "🦩", "Tăng trưởng cây nhiệt đới quanh đó.", "growth"],
      ["stegosaurus", "Stegosaurus", "🦕", "Giúp cây lớn nhanh hơn.", "growth"],
      ["toucan", "Toucan", "🦜", "Tăng kích thước cây nhiệt đới.", "value"],
      ["seal", "Seal", "🦭", "Có cơ hội hoàn lại Pet đã bán.", "gems"],
      ["ostrich", "Ostrich", "🪶", "Trứng nở ra Pet có tuổi khởi đầu cao hơn.", "hatch"]
    ],
    legendary: [
      ["crystal-fox", "Cáo pha lê", "💎🦊", "Bộ lông trong suốt phản chiếu ánh sáng.", "value", true],
      ["coral-otter", "Rái cá san hô", "🪸🦦", "Bơi lội giữa những nhánh san hô rực rỡ.", "yield", true],
      ["cow", "Cow", "🐄", "Tăng tốc độ phát triển cây.", "growth"],
      ["silver-monkey", "Silver Monkey", "🐒", "Tăng cơ hội nhân đôi nông sản.", "yield"],
      ["sea-otter", "Sea Otter", "🦦", "Tưới cây xung quanh và giúp cây lớn nhanh.", "growth"],
      ["turtle", "Turtle", "🐢", "Kéo dài hiệu quả tưới nước.", "growth"],
      ["pterodactyl", "Pterodactyl", "🦅", "Tăng tốc độ phát triển cây trong vườn.", "growth"],
      ["polar-bear", "Polar Bear", "🐻‍❄️", "Tạo hiệu ứng Chilled/Frozen cho cây gần đó.", "value"],
      ["mole", "Mole", "🐹", "Có cơ hội đào được kim cương hoặc vật phẩm.", "gems"],
      ["frog", "Frog", "🐸", "Giúp một cây ngẫu nhiên tăng trưởng nhanh.", "growth"],
      ["blood-hedgehog", "Blood Hedgehog", "🦔", "Tăng kích thước và biến thể cây họ gai.", "value"],
      ["blood-kiwi", "Blood Kiwi", "🥝", "Giảm thời gian ấp trứng.", "hatch"],
      ["grey-mouse", "Grey Mouse", "🐭", "Tăng kinh nghiệm Pet và tốc độ người chơi.", "xp"],
      ["brown-mouse", "Brown Mouse", "🐭", "Định kỳ tăng kinh nghiệm Pet.", "xp"],
      ["squirrel", "Squirrel", "🐿️", "Tăng kinh nghiệm và tiết kiệm công cụ.", "xp"],
      ["bear-bee", "Bear Bee", "🐻", "Tạo biến thể HoneyGlazed cho nông sản.", "value"],
      ["moth", "Moth", "🦋", "Hồi phục độ đói cho Pet khác.", "xp"],
      ["capybara", "Capybara", "🦫", "Giúp Pet khác no lâu và tăng kinh nghiệm.", "xp"],
      ["orangutan", "Orangutan", "🦧", "Có cơ hội tiết kiệm nguyên liệu chế tạo.", "seed"],
      ["peacock", "Peacock", "🦚", "Giảm hồi chiêu kỹ năng các Pet gần đó.", "growth"],
      ["scarlet-macaw", "Scarlet Macaw", "🦜", "Có cơ hội tạo biến thể Verdant.", "value"],
      ["sea-turtle", "Sea Turtle", "🐢", "Tặng kinh nghiệm cho một Pet ngẫu nhiên.", "xp"],
      ["panda", "Panda", "🐼", "Ăn Tre và tăng giá trị bán.", "value"]
    ],
    mythical: [
      ["star-deer", "Hươu sao", "🌟🦌", "Gạc tỏa sáng như bầu trời đầy sao.", "growth", true],
      ["red-giant-ant", "Red Giant Ant", "🐜", "Tăng cơ hội nhân đôi nông sản.", "yield"],
      ["red-fox", "Red Fox", "🦊", "Có thể tìm hạt giống hiếm.", "seed"],
      ["giant-ant", "Giant Ant", "🐜", "Tăng sản lượng khi thu hoạch.", "yield"],
      ["snail", "Snail", "🐌", "Tăng cơ hội nhận hạt giống sau thu hoạch.", "seed"],
      ["caterpillar", "Caterpillar", "🐛", "Giúp cây thân leo và cây lá lớn nhanh.", "growth"],
      ["praying-mantis", "Praying Mantis", "🦗", "Tăng cơ hội biến thể cho cây.", "value"],
      ["echo-frog", "Echo Frog", "🐸", "Giúp một cây trưởng thành sớm.", "growth"],
      ["owl", "Owl", "🦉", "Tăng kinh nghiệm cho Pet đang hoạt động.", "xp"],
      ["cooked-owl", "Cooked Owl", "🦉", "Có cơ hội tạo biến thể Cooked và tăng XP Pet.", "xp"],
      ["mimic-octopus", "Mimic Octopus", "🐙", "Sao chép kỹ năng của Pet khác.", "growth"],
      ["brontosaurus", "Brontosaurus", "🦕", "Tăng cơ hội thu hoạch thêm nông sản.", "yield"]
    ],
    divine: [
      ["moon-cat", "Mèo ánh trăng", "🐈‍⬛", "Người bạn bí ẩn dưới ánh trăng.", "value", true],
      ["season-pet", "Pet mùa giải", "🦄", "Bạn đồng hành đặc biệt của cuộc đua tuần.", "growth", true],
      ["dragonfly", "Dragonfly", "🪰", "Có cơ hội tạo biến thể Gold giá trị cao.", "value"],
      ["raccoon", "Raccoon", "🦝", "Có thể tìm nông sản quý.", "yield"],
      ["night-owl", "Night Owl", "🦉", "Tăng kinh nghiệm cho Pet đang trang bị.", "xp"],
      ["blood-owl", "Blood Owl", "🦉", "Tăng mạnh kinh nghiệm Pet.", "xp"],
      ["disco-bee", "Disco Bee", "🐝", "Có cơ hội tạo biến thể Disco.", "value"],
      ["queen-bee", "Queen Bee", "🐝", "Thụ phấn nhiều quả và hỗ trợ hồi kỹ năng.", "value"],
      ["kitsune", "Kitsune", "🦊", "Lan truyền biến thể giữa các cây.", "value"],
      ["t-rex", "T-Rex", "🦖", "Lan truyền biến thể giữa các cây.", "value"],
      ["spinosaurus", "Spinosaurus", "🦕", "Lan truyền biến thể giữa các cây.", "value"]
    ],
    transcendent: [
      ["top-dragon", "Long Vân vinh danh", "🐉✨", "Pet vinh danh đặc biệt từ bảng xếp hạng tuần.", "value", true]
    ]
  };

  const pets = Object.entries(petRows).flatMap(([rarity, rows]) => rows.map(([id, name, icon, ability, effect, leaderboardOnly]) => ({
    id, name, icon, rarity, ability, effect, leaderboardOnly: leaderboardOnly === true,
    sellGems: RARITIES[rarity]?.sellGems || 1
  })));
  const eggs = Object.entries(RARITIES)
    .filter(([rarity, data]) => data.eggCost && pets.some((pet) => pet.rarity === rarity))
    .map(([rarity, data]) => ({
    id: `${rarity}-egg`,
    name: `Trứng ${data.label}`,
    icon: "🥚",
    rarity,
    price: data.eggCost,
    hatchMs: data.hatchMs,
    sellGems: data.sellGems,
    petIds: pets.filter((pet) => pet.rarity === rarity && !pet.leaderboardOnly).map((pet) => pet.id)
  }));
  eggs.push({
    id: "transcendent-egg",
    name: "Trứng Siêu Cấp",
    icon: "🌟",
    rarity: "transcendent",
    price: null,
    leaderboardOnly: true,
    hatchMs: 4 * 60 * 60 * 1000,
    sellGems: 1000,
    petIds: pets.filter((pet) => pet.rarity === "divine" && !pet.leaderboardOnly).map((pet) => pet.id)
  });

  function normalizeIncubatingEgg(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const pets = Array.isArray(value.pets) ? value.pets
      : value.petId ? [{ instanceId: value.instanceId, petId: value.petId }] : [];
    const eggIds = Array.isArray(value.eggIds) ? value.eggIds : Array(pets.length).fill(value.eggId);
    if (eggIds.length < 1 || eggIds.length > 3
      || pets.length !== eggIds.length
      || typeof value.instanceId !== "string"
      || !pets.every((pet) => pet && typeof pet === "object" && !Array.isArray(pet))) {
      return null;
    }
    const eggConfigs = eggIds.map((eggId) => eggs.find((egg) => egg.id === eggId));
    const petsWithEggs = pets.map((pet, index) => ({ ...pet, eggId: pet.eggId || eggIds[index] }));
    const baseHatchDuration = Math.max(0, ...eggConfigs.map((egg) => egg?.hatchMs || 0));
    const savedHatchDuration = Number(value.hatchDurationMs);
    const hatchDuration = Number.isFinite(savedHatchDuration) && savedHatchDuration > 0
      ? savedHatchDuration
      : baseHatchDuration;
    if (eggConfigs.some((egg) => !egg)
      || petsWithEggs.length !== eggIds.length
      || !petsWithEggs.every((pet) => typeof pet.instanceId === "string"
        && eggConfigs[eggIds.indexOf(pet.eggId)]?.petIds.includes(pet.petId))
      || !Number.isFinite(Number(value.startedAt))
      || !Number.isFinite(Number(value.hatchAt))
      || hatchDuration < Math.max(30_000, Math.floor(baseHatchDuration / 2))
      || hatchDuration > baseHatchDuration
      || Number(value.hatchAt) !== Number(value.startedAt) + hatchDuration) {
      return null;
    }
    return { ...value, eggIds, pets: petsWithEggs, hatchDurationMs: hatchDuration };
  }

  const SHOP_ROTATION_MS = 5 * 60 * 1000;
  const SHOP_SEED_RARITIES = [
    ["common", 30],
    ["uncommon", 35],
    ["rare", 22],
    ["legendary", 8],
    ["mythical", 4],
    ["divine", 0.8],
    ["prismatic", 0.18],
    ["transcendent", 0.02]
  ];
  const SHOP_EGG_RARITIES = [
    ["common", 50],
    ["uncommon", 30],
    ["rare", 13],
    ["legendary", 5],
    ["mythical", 1.5],
    ["divine", 0.5]
  ];

  function createShopRandom(seed) {
    let value = 1779033703 ^ seed.length;
    for (let index = 0; index < seed.length; index += 1) {
      value = Math.imul(value ^ seed.charCodeAt(index), 3432918353);
      value = value << 13 | value >>> 19;
    }
    value = Math.imul(value ^ value >>> 16, 2246822507);
    value = Math.imul(value ^ value >>> 13, 3266489909);
    value ^= value >>> 16;
    return () => {
      value += 0x6D2B79F5;
      let next = value;
      next = Math.imul(next ^ (next >>> 15), next | 1);
      next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
      return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };
  }

  function weightedPick(random, options) {
    const total = options.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = random() * total;
    for (const [value, weight] of options) {
      roll -= weight;
      if (roll < 0) return value;
    }
    return options[options.length - 1][0];
  }

  function stockForRarity(random, rarity, type) {
    const ranges = type === "seed"
      ? {
        common: [5, 9], uncommon: [4, 7], rare: [2, 4], legendary: [1, 2],
        mythical: [1, 2], divine: [1, 1], prismatic: [1, 1], transcendent: [1, 1]
      }
      : {
        common: [3, 5], uncommon: [2, 4], rare: [1, 2], legendary: [1, 1],
        mythical: [1, 1], divine: [1, 1]
      };
    const [minimum, maximum] = ranges[rarity] || [1, 1];
    return minimum + Math.floor(random() * (maximum - minimum + 1));
  }

  function createOffers(items, count, rarityWeights, type, random) {
    const selected = [];
    const usedIds = new Set();
    for (let index = 0; index < count; index += 1) {
      const rarity = weightedPick(random, rarityWeights);
      let candidates = items.filter((item) => item.rarity === rarity && !usedIds.has(item.id));
      if (!candidates.length) {
        const isLowRarity = ["common", "uncommon"].includes(rarity);
        candidates = items.filter((item) => (
          ["common", "uncommon"].includes(item.rarity) === isLowRarity
          && !usedIds.has(item.id)
        ));
      }
      if (!candidates.length) break;
      const item = candidates[Math.floor(random() * candidates.length)];
      usedIds.add(item.id);
      selected.push(item);
    }
    return selected.map((item) => ({ ...item, stock: stockForRarity(random, item.rarity, type) }));
  }

  function getFarmShopRotation(uid, now = Date.now(), purchases = null) {
    const timestamp = Number(now);
    const bucket = Math.floor(timestamp / SHOP_ROTATION_MS);
    const playerId = typeof uid === "string" && uid ? uid : "guest";
    const random = createShopRandom(`${playerId}:${bucket}`);
    const seedPool = seeds.filter((seed) => Number.isSafeInteger(seed.sheckles));
    const eggPool = eggs.filter((egg) => !egg.leaderboardOnly && Number.isFinite(egg.price));
    const seedBasicsPool = seedPool.filter((seed) => ["common", "uncommon"].includes(seed.rarity));
    const seedCommon = createOffers(
      seedBasicsPool.filter((seed) => seed.rarity === "common"),
      1,
      [["common", 1]],
      "seed",
      random
    );
    const seedBasics = [
      ...seedCommon,
      ...createOffers(
        seedBasicsPool.filter((seed) => !seedCommon.some((offer) => offer.id === seed.id)),
        2,
        [["common", 65], ["uncommon", 35]],
        "seed",
        random
      )
    ];
    const seedFeature = createOffers(
      seedPool.filter((seed) => !seedBasics.some((offer) => offer.id === seed.id)),
      1,
      SHOP_SEED_RARITIES,
      "seed",
      random
    );
    const eggBasics = createOffers(
      eggPool.filter((egg) => egg.rarity === "common"),
      1,
      [["common", 1]],
      "egg",
      random
    );
    const eggFeature = createOffers(
      eggPool.filter((egg) => !eggBasics.some((offer) => offer.id === egg.id)),
      1,
      SHOP_EGG_RARITIES,
      "egg",
      random
    );
    const currentPurchases = Number(purchases?.bucket) === bucket ? purchases : {};
    const addPurchaseState = (offers, category) => offers.map((offer) => {
      const purchased = Math.max(0, Math.floor(Number(currentPurchases[category]?.[offer.id]) || 0));
      return {
        ...offer,
        purchased,
        remaining: Math.max(0, offer.stock - purchased)
      };
    });

    return {
      bucket,
      refreshAt: (bucket + 1) * SHOP_ROTATION_MS,
      seeds: addPurchaseState([...seedBasics, ...seedFeature], "seeds"),
      eggs: addPurchaseState([...eggBasics, ...eggFeature], "eggs")
    };
  }

  function recordFarmShopPurchase(purchases, shop, category, itemId) {
    if (!["seeds", "eggs"].includes(category)) return null;
    const offer = shop?.[category]?.find((item) => item.id === itemId);
    if (!offer || offer.remaining < 1) return null;
    const current = Number(purchases?.bucket) === shop.bucket ? purchases : {};
    const updated = {
      bucket: shop.bucket,
      seeds: { ...(current.seeds || {}) },
      eggs: { ...(current.eggs || {}) }
    };
    updated[category][itemId] = offer.purchased + 1;
    return updated;
  }

  function breedAnimals(animals, now, limit = 10, createId) {
    const current = Array.isArray(animals) ? animals : [];
    if (current.length >= limit) return { animals: current, bredKind: "" };
    const matureMs = 3 * 24 * 60 * 60 * 1000;
    const breedingCooldownMs = 7 * 24 * 60 * 60 * 1000;
    const parent = current.find((animal) =>
      Number(animal.happiness) >= 3
      && now - Number(animal.bornAt) >= matureMs
      && now - Number(animal.lastBreedAt || animal.bornAt) >= breedingCooldownMs
      && current.some((partner) => partner.id !== animal.id
        && partner.kind === animal.kind
        && Number(partner.happiness) >= 3
        && now - Number(partner.bornAt) >= matureMs
        && now - Number(partner.lastBreedAt || partner.bornAt) >= breedingCooldownMs));
    if (!parent || typeof createId !== "function") return { animals: current, bredKind: "" };

    return {
      animals: [
        ...current.map((animal) => animal.kind === parent.kind
          ? { ...animal, lastBreedAt: now, happiness: 0 }
          : animal),
        {
          id: createId(),
          kind: parent.kind,
          bornAt: now,
          lastCollectedAt: 0,
          lastBreedAt: now,
          happiness: 0
        }
      ],
      bredKind: parent.kind
    };
  }

  return Object.freeze({
    rarities: RARITIES,
    weather: FARM_WEATHER,
    seeds,
    bulkHarvestCost: BULK_HARVEST_COST,
    petMaxLevel: PET_MAX_LEVEL,
    petXpPerLevel: PET_XP_PER_LEVEL,
    petHungerPerHour: PET_HUNGER_PER_HOUR,
    petFeedRestore: PET_FEED_RESTORE,
    petFeedGemCost: PET_FEED_GEM_COST,
    petFeedPurchaseAmount: PET_FEED_PURCHASE_AMOUNT,
    isCropExhausted,
    swapGardenPet,
    getGardenPetEffects,
    getFarmWeatherEffects,
    getFarmWeatherConfig,
    combineFarmEffects,
    applyFarmWeather,
    activateGardenPetEffects,
    advancePetHunger,
    feedGardenPets,
    getPetLevelProgress,
    getPetEffectiveness,
    getPetPassiveCooldownMs,
    getPetPassiveTriggerLabel,
    getPetPassiveWeatherLabel,
    isPetPassiveWeatherActive,
    getPetPassiveValue,
    getPetPassiveDescription,
    getCropGrowMs,
    getHatchDurationMs,
    getSaleGems,
    applyHarvestPassives,
    canHarvestCrop,
    nextCropAfterHarvest,
    harvestReadyCrops,
    pets,
    eggs,
    normalizeIncubatingEgg,
    SHOP_ROTATION_MS,
    getFarmShopRotation,
    recordFarmShopPurchase,
    breedAnimals
  });
});
