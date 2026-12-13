const { afterEach, test } = require("node:test");
const assert = require("node:assert/strict");
const {
  createPocketBaseDatabase,
  serverTimestamp
} = require("../api/pocketbase-database");
const { createFallbackDatabase } = require("../api/fallback-database");

const originalEnvironment = {
  POCKETBASE_URL: process.env.POCKETBASE_URL,
  POCKETBASE_ADMIN_EMAIL: process.env.POCKETBASE_ADMIN_EMAIL,
  POCKETBASE_ADMIN_PASSWORD: process.env.POCKETBASE_ADMIN_PASSWORD
};
const originalFetch = global.fetch;

afterEach(() => {
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  global.fetch = originalFetch;
});

test("PocketBase document transactions send optimistic read versions", async () => {
  process.env.POCKETBASE_URL = "https://pocketbase.example.invalid";
  process.env.POCKETBASE_ADMIN_EMAIL = "admin@example.invalid";
  process.env.POCKETBASE_ADMIN_PASSWORD = "not-a-real-password";
  const requests = [];
  global.fetch = async (url, options) => {
    const requestUrl = String(url);
    if (requestUrl.endsWith("/api/collections/_superusers/auth-with-password")) {
      return new Response(JSON.stringify({
        token: "test-token",
        record: { id: "superuser", collectionName: "_superusers", collectionId: "_superusers" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }

    assert.equal(requestUrl, "https://pocketbase.example.invalid/api/studymap/store");
    assert.equal(options.headers["Content-Type"], "application/json");
    const body = JSON.parse(options.body);
    requests.push(body);
    if (body.operation === "read") {
      return new Response(JSON.stringify({
        exists: true,
        version: 7,
        data: { gems: 10, updatedAt: "2026-01-02T03:04:05.000Z" }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ committed: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };

  const db = createPocketBaseDatabase();
  const profile = db.collection("studyProfiles").doc("firebase-user-1");
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(profile);
    assert.equal(snapshot.data().gems, 10);
    assert.equal(snapshot.data().updatedAt.toMillis(), Date.parse("2026-01-02T03:04:05.000Z"));
    transaction.set(profile, { gems: 15, updatedAt: serverTimestamp() }, { merge: true });
  });

  assert.equal(requests.length, 2);
  assert.equal(requests[0].operation, "read");
  assert.deepEqual(requests[1].reads, [{
    path: "studyProfiles/firebase-user-1",
    exists: true,
    version: 7
  }]);
  assert.equal(requests[1].writes[0].merge, true);
  assert.equal(requests[1].writes[0].data.gems, 15);
});

test("falls back to Firestore when PocketBase is unavailable", async () => {
  const fallbackCalls = [];
  const database = createFallbackDatabase(
    {
      collection() {
        return { doc: () => ({
          get: async () => {
            throw Object.assign(new Error("PocketBase network failure"), { status: 0 });
          }
        }) };
      }
    },
    {
      collection(name) {
        return { doc: (id) => ({
          get: async () => {
            fallbackCalls.push(`${name}/${id}`);
            return { exists: true, data: () => ({ source: "firestore" }) };
          }
        }) };
      }
    }
  );

  const snapshot = await database.collection("profiles").doc("student-1").get();

  assert.equal(snapshot.data().source, "firestore");
  assert.deepEqual(fallbackCalls, ["profiles/student-1"]);
});

test("falls through Firestore quota errors to the third backend", async () => {
  const calls = [];
  const makeBackend = (name, failure, value) => ({
    collection() {
      return { doc: () => ({
        get: async () => {
          calls.push(name);
          if (failure) throw failure;
          return { data: () => ({ source: value }) };
        }
      }) };
    }
  });
  const database = createFallbackDatabase(
    makeBackend("pocketbase", Object.assign(new Error("unavailable"), { status: 0 })),
    makeBackend("firestore", Object.assign(new Error("quota"), { code: "resource-exhausted" })),
    {},
    makeBackend("supabase", null, "supabase")
  );

  const snapshot = await database.collection("profiles").doc("student-1").get();

  assert.equal(snapshot.data().source, "supabase");
  assert.deepEqual(calls, ["pocketbase", "firestore", "supabase"]);
});

test("does not replay a failed transaction callback against a fallback backend", async () => {
  const calls = [];
  const database = createFallbackDatabase(
    { runTransaction: async () => {
      calls.push("pocketbase");
      throw Object.assign(new Error("unavailable"), { status: 0 });
    } },
    { runTransaction: async () => {
      calls.push("firestore");
      throw Object.assign(new Error("quota"), { code: "resource-exhausted" });
    } },
    {},
    { runTransaction: async (callback) => {
      calls.push("supabase");
      return callback({ set() {} });
    } }
  );

  await assert.rejects(database.runTransaction(async () => "read result"), { status: 0 });
  assert.deepEqual(calls, ["pocketbase"]);
});

test("unwraps paired document references inside transactions", async () => {
  const calls = [];
  const makeBackend = (name) => ({
    collection(collectionName) {
      return {
        doc(id) {
          return { backend: name, path: `${collectionName}/${id}` };
        }
      };
    },
    runTransaction(callback) {
      return callback({
        async get(reference) {
          assert.equal(reference.backend, name);
          calls.push(`${name}:get`);
          return reference;
        },
        set(reference) {
          assert.equal(reference.backend, name);
          calls.push(`${name}:set`);
        }
      });
    }
  });
  const database = createFallbackDatabase(
    makeBackend("pocketbase"),
    makeBackend("firestore")
  );

  await database.runTransaction(async (transaction) => {
    const poll = database.collection("studyPolls").doc("general");
    const snapshot = await transaction.get(poll);
    assert.equal(snapshot.path, "studyPolls/general");
    transaction.set(poll, { votes: 1 });
  });

  assert.deepEqual(calls, ["pocketbase:get", "pocketbase:set"]);
});

test("unwraps paired document references passed to getAll", async () => {
  const makeBackend = (name) => ({
    collection(collectionName) {
      return {
        doc(id) {
          return { backend: name, path: `${collectionName}/${id}` };
        }
      };
    },
    async getAll(...references) {
      assert.ok(references.every((reference) => reference.backend === name));
      return references;
    }
  });
  const database = createFallbackDatabase(
    makeBackend("pocketbase"),
    makeBackend("firestore")
  );
  const profiles = [
    database.collection("studyProfiles").doc("student-1"),
    database.collection("studyProfiles").doc("student-2")
  ];

  const snapshots = await database.getAll(...profiles);

  assert.deepEqual(snapshots.map((snapshot) => snapshot.path), [
    "studyProfiles/student-1",
    "studyProfiles/student-2"
  ]);
});

test("does not route unclassified Firestore errors to Supabase", async () => {
  const calls = [];
  const database = createFallbackDatabase(
    { collection: () => ({ doc: () => ({ get: async () => {
      calls.push("pocketbase");
      throw Object.assign(new Error("unavailable"), { status: 0 });
    } }) }) },
    { collection: () => ({ doc: () => ({ get: async () => {
      calls.push("firestore");
      throw new Error("application transaction failed");
    } }) }) },
    {},
    { collection: () => ({ doc: () => ({ get: async () => {
      calls.push("supabase");
      return { data: () => ({ source: "supabase" }) };
    } }) }) }
  );

  await assert.rejects(database.collection("profiles").doc("student-1").get(), /application transaction failed/);
  assert.deepEqual(calls, ["pocketbase", "firestore"]);
});

test("does not replay a write when its commit acknowledgement is ambiguous", async () => {
  const calls = [];
  const database = createFallbackDatabase(
    { collection: () => ({ doc: () => ({ set: async () => {
      calls.push("pocketbase");
      throw Object.assign(new Error("connection dropped after commit"), {
        status: 0,
        ambiguousWrite: true
      });
    } }) }) },
    { collection: () => ({ doc: () => ({ set: async () => calls.push("firestore") }) }) },
    {},
    { collection: () => ({ doc: () => ({ set: async () => calls.push("supabase") }) }) }
  );

  await assert.rejects(database.collection("profiles").doc("student-1").set({ gems: 10 }), {
    ambiguousWrite: true
  });
  assert.deepEqual(calls, ["pocketbase"]);
});

test("does not write to a fallback backend after a primary transaction commit fails", async () => {
  const calls = [];
  const database = createFallbackDatabase(
    {
      runTransaction: async (callback) => {
        calls.push("pocketbase");
        await callback({ set() { calls.push("pocketbase:write"); } });
        throw Object.assign(new Error("PocketBase commit failed"), { status: 500 });
      }
    },
    {
      runTransaction: async () => {
        calls.push("firestore");
        return "committed";
      }
    }
  );

  await assert.rejects(database.runTransaction((transaction) => {
    transaction.set({}, { gems: 10 });
  }), { status: 500 });
  assert.deepEqual(calls, ["pocketbase", "pocketbase:write"]);
});

test("does not fall back for a failed direct write", async () => {
  const calls = [];
  const database = createFallbackDatabase(
    {
      collection: () => ({ doc: () => ({ set: async () => {
        calls.push("pocketbase");
        throw Object.assign(new Error("PocketBase write failed"), { status: 500 });
      } }) })
    },
    {
      collection: () => ({ doc: () => ({ set: async () => calls.push("firestore") }) })
    }
  );

  await assert.rejects(database.collection("profiles").doc("student-1").set({ gems: 10 }), {
    status: 500
  });
  assert.deepEqual(calls, ["pocketbase"]);
});

test("does not retry a transaction on another backend after an ambiguous failure", async () => {
  const calls = [];
  const database = createFallbackDatabase(
    { runTransaction: async () => {
      calls.push("pocketbase");
      throw Object.assign(new Error("offline"), { status: 0 });
    } },
    { runTransaction: async (callback) => {
      calls.push("firestore");
      await callback({ set() {} });
      throw Object.assign(new Error("commit timed out"), { code: "deadline-exceeded" });
    } },
    {},
    { runTransaction: async (callback) => {
      calls.push("supabase");
      return callback({ set() {} });
    } }
  );

  await assert.rejects(database.runTransaction((transaction) => {
    transaction.set({}, { gems: 10 });
  }), { status: 0 });
  assert.deepEqual(calls, ["pocketbase"]);
});

test("does not fall back for transaction conflicts", async () => {
  let fallbackCalled = false;
  const database = createFallbackDatabase(
    { runTransaction: async () => { throw Object.assign(new Error("conflict"), { status: 409 }); } },
    {
      runTransaction: async () => {
        fallbackCalled = true;
        return "fallback";
      }
    }
  );

  await assert.rejects(database.runTransaction(async () => "primary"), { status: 409 });
  assert.equal(fallbackCalled, false);
});
