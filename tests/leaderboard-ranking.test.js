const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getWeeklyRankedEntries } = require("../api/_leaderboard-ranking");

function createEntriesRef(entries, compositeIndexAvailable) {
  const queries = [];
  return {
    queries,
    orderBy(field, direction) {
      queries.push([field, direction]);
      const createQuery = (composite) => {
        let cursor = -1;
        let limit = 0;
        return {
        orderBy(secondField, secondDirection) {
          queries.push([secondField, secondDirection]);
          return createQuery(true);
        },
        limit(value) {
          limit = value;
          return this;
        },
        startAfter(entry) {
          const sorted = [...entries].sort((left, right) =>
            right.data().points - left.data().points || left.id.localeCompare(right.id)
          );
          cursor = sorted.findIndex((item) => item.id === entry.id);
          return this;
        },
        async get() {
          if (composite && !compositeIndexAvailable) {
            throw Object.assign(new Error("The query requires an index"), { code: 9 });
          }
          const sorted = [...entries].sort((left, right) => {
            const pointsDifference = right.data().points - left.data().points;
            return pointsDifference || left.id.localeCompare(right.id);
          });
          const docs = sorted.slice(cursor + 1, cursor + 1 + limit);
          return { docs, size: docs.length, empty: docs.length === 0 };
        }
      };
      };
      return createQuery(false);
    }
  };
}

function entry(id, points, timestamp) {
  return {
    id,
    data: () => ({ points, updatedAt: { toMillis: () => timestamp } })
  };
}

test("falls back without losing equal-score time ordering when the composite index is missing", async () => {
  const entries = [
    entry("later", 20, 200),
    entry("earlier-b", 20, 100),
    entry("earlier-a", 20, 100),
    entry("lower", 18, 50)
  ];
  const ref = createEntriesRef(entries, false);
  const result = await getWeeklyRankedEntries(ref, 3);

  assert.deepEqual(result.docs.map((item) => item.id), ["earlier-a", "earlier-b", "later"]);
});

test("uses the composite index when available", async () => {
  const ref = createEntriesRef([entry("top", 30, 200)], true);
  const result = await getWeeklyRankedEntries(ref, 3);

  assert.equal(result.docs[0].id, "top");
  assert.deepEqual(ref.queries, [["points", "desc"], ["updatedAt", "asc"]]);
});
