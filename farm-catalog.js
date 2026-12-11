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

  const seedRows = [
    ["carrot", "Cà rốt", "🥕", "common", 10, "single", "10", "Cây cơ bản, lớn nhanh; Bunny yêu thích."],
    ["strawberry", "Dâu tây", "🍓", "common", 50, "multiple", "50", "Cây bụi cho thu hoạch nhiều lần."],
    ["blueberry", "Việt quất", "🫐", "uncommon", 400, "multiple", "400", "Cây họ Berry, cho nhiều quả nhỏ."],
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
    ["beanstalk", "Cây đậu thần", "🫘", "prismatic", 10000000, "multiple", "10.000.000", "Cây khổng lồ vươn cao."],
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
    ["weeping-branch", "Cành than khóc", "🌿", "divine", 25000000, "multiple", "Sự kiện", "Có thể tạo đột biến Desolate."],
    ["bonanza-bloom", "Hoa Bonanza", "🌸", "divine", 25000000, "multiple", "Sự kiện", "Hỗ trợ giảm thời gian ấp trứng."],
    ["firework-fern", "Dương xỉ pháo hoa", "🎆", "divine", 25000000, "multiple", "Sự kiện", "Pháo hoa giúp cây quanh đó lớn nhanh."],
    ["peppermint-pine", "Thông bạc hà", "🎄", "divine", 25000000, "multiple", "Sự kiện", "Cây chủ đề Giáng Sinh hỗ trợ trứng."],
    ["silver-carrot", "Cà rốt bạc", "🥕", "divine", 1000000, "single", "Gói hạt bạc", "Phiên bản bạc có giá trị cao hơn."],
    ["silver-beanstalk", "Đậu thần bạc", "🫘", "divine", 10000000, "multiple", "Gói hạt bạc", "Phiên bản bạc có giá trị cao hơn."],
    ["silver-romanesco", "Romanesco bạc", "🥦", "divine", 88000000, "multiple", "Gói hạt bạc", "Phiên bản bạc có giá trị cao hơn."],
    ["sunflower", "Hướng dương", "🌻", "divine", 1000000, "single", "Flower Seed Pack", "Hạt hiếm trong gói hoa."],
    ["firewell", "Firewell", "🌺", "divine", 1000000, "single", "Fall Seed Pack", "Hạt hiếm trong gói mùa thu."],
    ["multitrap", "Multitrap", "🌱", "divine", 1000000, "single", "Prime Seed Pack", "Hạt hiếm trong gói Prime."],
    ["wispwing", "Wispwing", "✨", "divine", 1000000, "single", "Enchanted Seed Pack", "Hạt hiếm trong gói phép thuật."],
    ["frostwing", "Frostwing", "❄️", "divine", 1000000, "single", "Holiday Seed Pack", "Hạt hiếm trong gói lễ hội."]
  ];

  const seeds = seedRows.map(([id, name, icon, rarity, sheckles, harvest, source, description], index) => ({
    id, name, icon, rarity, sheckles, harvest, source, description,
    price: Math.max(1, Math.ceil(sheckles / 1000000)),
    sellGems: ({ common: 1, uncommon: 2, rare: 4, legendary: 8, mythical: 16, divine: 30, prismatic: 60, transcendent: 100 }[rarity] || 1),
    growMs: ({ common: 45, uncommon: 90, rare: 180, legendary: 300, mythical: 480, divine: 720, prismatic: 900, transcendent: 1200 }[rarity] || 720) * 1000,
    sell: Math.max(1, Math.floor(Math.max(1, Math.ceil(sheckles / 1000000)) * (harvest === "multiple" ? 0.12 : 0.18))),
    effectHue: Math.round(index * 137.508 % 360),
    effectDuration: `${2.8 + (index % 9) * 0.37}s`
  }));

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
      ["pumpkin-rat", "Pumpkin Rat", "🐀", "Tương tác với cây họ bí.", "value"]
    ],
    uncommon: [
      ["black-bunny", "Black Bunny", "🐇", "Tăng giá trị thu hoạch Cà rốt.", "value"],
      ["cat", "Cat", "🐱", "Khi nghỉ ngơi, giúp quả mới mọc to hơn.", "value"],
      ["chicken", "Chicken", "🐔", "Tăng tốc độ ấp trứng.", "hatch"],
      ["deer", "Deer", "🦌", "Có cơ hội giữ lại quả Berry sau khi hái.", "yield"],
      ["bee", "Bee", "🐝", "Thụ phấn cây gần đó, tăng giá trị nông sản.", "value"],
      ["hyrax", "Hyrax", "🐾", "Có cơ hội tìm hạt Fissure Berry.", "seed"],
      ["blue-jay", "Blue Jay", "🐦", "Tăng nhẹ tốc độ phát triển cây.", "growth"],
      ["bat", "Bat", "🦇", "Hỗ trợ đột biến ban đêm và sương mù.", "value"],
      ["goat", "Goat", "🐐", "Ăn cỏ và tạo phần thưởng nhỏ.", "gems"]
    ],
    rare: [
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
      ["toucan", "Toucan", "🦜", "Tăng kích thước cây nhiệt đới.", "value"],
      ["seal", "Seal", "🦭", "Có cơ hội hoàn lại Pet đã bán.", "gems"],
      ["ostrich", "Ostrich", "🪶", "Trứng nở ra Pet có tuổi khởi đầu cao hơn.", "hatch"]
    ],
    legendary: [
      ["cow", "Cow", "🐄", "Tăng tốc độ phát triển cây.", "growth"],
      ["silver-monkey", "Silver Monkey", "🐒", "Tăng cơ hội nhân đôi nông sản.", "yield"],
      ["sea-otter", "Sea Otter", "🦦", "Tưới cây xung quanh và giúp cây lớn nhanh.", "growth"],
      ["turtle", "Turtle", "🐢", "Kéo dài hiệu quả tưới nước.", "growth"],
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
      ["red-giant-ant", "Red Giant Ant", "🐜", "Tăng cơ hội nhân đôi nông sản.", "yield"],
      ["red-fox", "Red Fox", "🦊", "Có thể tìm hạt giống hiếm.", "seed"],
      ["giant-ant", "Giant Ant", "🐜", "Tăng sản lượng khi thu hoạch.", "yield"],
      ["snail", "Snail", "🐌", "Tăng cơ hội nhận hạt giống sau thu hoạch.", "seed"],
      ["caterpillar", "Caterpillar", "🐛", "Giúp cây thân leo và cây lá lớn nhanh.", "growth"],
      ["praying-mantis", "Praying Mantis", "🦗", "Tăng cơ hội biến thể cho cây.", "value"],
      ["echo-frog", "Echo Frog", "🐸", "Giúp một cây trưởng thành sớm.", "growth"],
      ["owl", "Owl", "🦉", "Tăng kinh nghiệm cho Pet đang hoạt động.", "xp"],
      ["cooked-owl", "Cooked Owl", "🦉", "Có cơ hội tạo biến thể Cooked và tăng XP Pet.", "xp"],
      ["mimic-octopus", "Mimic Octopus", "🐙", "Sao chép kỹ năng của Pet khác.", "growth"]
    ],
    divine: [
      ["dragonfly", "Dragonfly", "🪰", "Có cơ hội tạo biến thể Gold giá trị cao.", "value"],
      ["raccoon", "Raccoon", "🦝", "Có thể tìm nông sản quý.", "yield"],
      ["night-owl", "Night Owl", "🦉", "Tăng kinh nghiệm cho Pet đang trang bị.", "xp"],
      ["blood-owl", "Blood Owl", "🦉", "Tăng mạnh kinh nghiệm Pet.", "xp"],
      ["disco-bee", "Disco Bee", "🐝", "Có cơ hội tạo biến thể Disco.", "value"],
      ["queen-bee", "Queen Bee", "🐝", "Thụ phấn nhiều quả và hỗ trợ hồi kỹ năng.", "value"],
      ["kitsune", "Kitsune", "🦊", "Lan truyền biến thể giữa các cây.", "value"],
      ["t-rex", "T-Rex", "🦖", "Lan truyền biến thể giữa các cây.", "value"],
      ["spinosaurus", "Spinosaurus", "🦕", "Lan truyền biến thể giữa các cây.", "value"]
    ]
  };

  const pets = Object.entries(petRows).flatMap(([rarity, rows]) => rows.map(([id, name, icon, ability, effect]) => ({
    id, name, icon, rarity, ability, effect,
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
    petIds: pets.filter((pet) => pet.rarity === rarity).map((pet) => pet.id)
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
    petIds: pets.filter((pet) => pet.rarity === "divine").map((pet) => pet.id)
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
    const hatchDuration = Math.max(0, ...eggConfigs.map((egg) => egg?.hatchMs || 0));
    if (eggConfigs.some((egg) => !egg)
      || petsWithEggs.length !== eggIds.length
      || !petsWithEggs.every((pet) => typeof pet.instanceId === "string"
        && eggConfigs[eggIds.indexOf(pet.eggId)]?.petIds.includes(pet.petId))
      || !Number.isFinite(Number(value.startedAt))
      || !Number.isFinite(Number(value.hatchAt))
      || Number(value.hatchAt) !== Number(value.startedAt) + hatchDuration) {
      return null;
    }
    return { ...value, eggIds, pets: petsWithEggs };
  }

  return Object.freeze({ rarities: RARITIES, seeds, pets, eggs, normalizeIncubatingEgg });
});
