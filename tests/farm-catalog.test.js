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
