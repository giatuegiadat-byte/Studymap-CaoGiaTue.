const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/study");

test("resource heart saves replace oversized legacy documents", async () => {
  let saved;
  const db = {
    collection(name) {
      assert.equal(name, "studyResources");
      return {
        doc(uid) {
          assert.equal(uid, "user-1");
          return {
            async set(...args) {
              saved = args;
            }
          };
        }
      };
    }
  };

  await handler.saveResourceHearts(db, "user-1", 4, "server-time");

  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0], {
    hearts: 4,
    updatedAt: "server-time"
  });
});