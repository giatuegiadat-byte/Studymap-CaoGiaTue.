const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");
const { createSupabaseDatabase, serverTimestamp } = require("../api/supabase-database");

const originalUrl = process.env.SUPABASE_URL;
const originalSecret = process.env.SUPABASE_SECRET_KEY;
const originalServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
const originalFetch = global.fetch;

afterEach(() => {
  if (originalUrl === undefined) delete process.env.SUPABASE_URL;
  else process.env.SUPABASE_URL = originalUrl;
  if (originalSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
  else process.env.SUPABASE_SECRET_KEY = originalSecret;
  if (originalServiceRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceRole;
  global.fetch = originalFetch;
});

test("reads and filters versioned documents through the Supabase REST API", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  const rows = [
    { path: "profiles/one", data: { grade: "7", points: 20 }, version: 1, updated_at: "2026-12-01T00:00:00.000Z" },
    { path: "profiles/two", data: { grade: "8", points: 40 }, version: 2, updated_at: "2026-12-02T00:00:00.000Z" },
    { path: "profiles/three", data: { grade: "7", points: 30 }, version: 3, updated_at: "2026-12-03T00:00:00.000Z" }
  ];
  global.fetch = async (url, options) => {
    const parsedUrl = new URL(url);
    assert.equal(options.headers.apikey, "server-secret");
    assert.match(parsedUrl.pathname, /\/rest\/v1\/study_documents$/);
    return new Response(JSON.stringify(rows), { status: 200 });
  };

  const result = await createSupabaseDatabase()
    .collection("profiles")
    .where("grade", "==", "7")
    .orderBy("points", "desc")
    .limit(1)
    .get();

  assert.equal(result.size, 1);
  assert.equal(result.docs[0].id, "three");
  assert.equal(result.docs[0].data().points, 30);
  assert.equal(result.docs[0].updateTime.seconds, Math.floor(Date.parse("2026-12-03T00:00:00.000Z") / 1000));
});

test("commits Supabase transactions with read versions and server timestamp markers", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  const requests = [];
  global.fetch = async (url, options) => {
    const parsedUrl = new URL(url);
    requests.push({ url: parsedUrl, options });
    if (options.method === "GET") {
      return new Response(JSON.stringify([{
        path: "profiles/student-1",
        data: { gems: 8 },
        version: 6,
        updated_at: "2026-12-05T00:00:00.000Z"
      }]), { status: 200 });
    }
    return new Response(JSON.stringify({ committed: true }), { status: 200 });
  };

  const database = createSupabaseDatabase();
  const profile = database.collection("profiles").doc("student-1");
  await database.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(profile);
    assert.equal(snapshot.data().gems, 8);
    transaction.set(profile, { gems: 12, updatedAt: serverTimestamp() }, { merge: true });
  });

  assert.equal(requests.length, 2);
  assert.equal(requests[0].options.method, "GET");
  assert.equal(requests[1].url.pathname, "/rest/v1/rpc/studymap_commit_documents");
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    p_reads: [{ path: "profiles/student-1", exists: true, version: 6 }],
    p_writes: [{
      type: "set",
      path: "profiles/student-1",
      data: { gems: 12, updatedAt: { __studymapServerTimestamp: true } },
      merge: true
    }]
  });
});