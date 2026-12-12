const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");
const {
  request,
  commitAccountState,
  mirrorAccountSnapshots,
  readAccountSnapshot,
  canFallbackWrite,
  SupabaseRequestError
} = require("../api/supabase");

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

test("requires a server-only Supabase secret", async () => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SECRET_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  await assert.rejects(request("study_poll_stats"), (error) =>
    error instanceof SupabaseRequestError && error.code === "CONFIGURATION");
});

test("rejects malformed or non-HTTPS Supabase project URLs before fetching", async () => {
  process.env.SUPABASE_URL = "http://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  let fetchCalled = false;
  global.fetch = async () => {
    fetchCalled = true;
    return new Response("[]", { status: 200 });
  };

  await assert.rejects(request("study_poll_stats"), (error) =>
    error instanceof SupabaseRequestError
      && error.code === "CONFIGURATION"
      && error.message.includes("HTTPS"));
  assert.equal(fetchCalled, false);
});

test("uses the Supabase secret for server requests and parses JSON", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co/";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  let requestUrl;
  let requestOptions;
  global.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify([{ votes: 4 }]), { status: 200 });
  };

  const result = await request("study_poll_stats?limit=1");

  assert.equal(requestUrl, "https://example.supabase.co/rest/v1/study_poll_stats?limit=1");
  assert.equal(requestOptions.headers.apikey, "server-secret");
  assert.equal(requestOptions.headers.Authorization, "Bearer server-secret");
  assert.deepEqual(result, [{ votes: 4 }]);
});

test("commits account state through the server-only idempotent RPC", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  let requestUrl;
  let requestOptions;
  global.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify({ ok: true, duplicate: false }), { status: 200 });
  };

  const result = await commitAccountState({
    firebaseUid: "firebase-user",
    requestId: "82fe2161-88c4-48b3-a5ad-0aab93dcde08",
    action: "farm-action",
    expectedProfileRevision: 3,
    profile: { gems: 20 },
    expectedFarmRevision: 7,
    farm: { plots: [] },
    result: { success: true }
  });

  assert.equal(requestUrl, "https://example.supabase.co/rest/v1/rpc/studymap_commit_account_state");
  assert.equal(requestOptions.method, "POST");
  assert.deepEqual(JSON.parse(requestOptions.body), {
    p_firebase_uid: "firebase-user",
    p_request_id: "82fe2161-88c4-48b3-a5ad-0aab93dcde08",
    p_action: "farm-action",
    p_expected_profile_revision: 3,
    p_profile: { gems: 20 },
    p_expected_farm_revision: 7,
    p_farm: { plots: [] },
    p_result: { success: true }
  });
  assert.deepEqual(result, { ok: true, duplicate: false });
});

test("mirrors versioned account snapshots through one Supabase RPC", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  let requestUrl;
  let requestOptions;
  global.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify({ ok: true, profiles: 1, farms: 1 }), { status: 200 });
  };

  const result = await mirrorAccountSnapshots({
    firebaseUid: "firebase-user",
    profileRevision: "1786500000123456789",
    profile: { gems: 20 },
    farmRevision: "1786500000123456790",
    farm: { plots: [] }
  });

  assert.equal(requestUrl, "https://example.supabase.co/rest/v1/rpc/studymap_mirror_account_snapshot");
  assert.equal(requestOptions.method, "POST");
  assert.deepEqual(JSON.parse(requestOptions.body), {
    p_firebase_uid: "firebase-user",
    p_profile_revision: "1786500000123456789",
    p_profile: { gems: 20 },
    p_farm_revision: "1786500000123456790",
    p_farm: { plots: [] }
  });
  assert.deepEqual(result, { ok: true, profiles: 1, farms: 1 });
});

test("reads only one server-side account snapshot for its requested resource", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  let requestUrl;
  global.fetch = async (url) => {
    requestUrl = url;
    return new Response(JSON.stringify([{ profile: { gems: 20 }, source_revision: "42" }]), { status: 200 });
  };

  const result = await readAccountSnapshot("firebase/user", "profile");

  assert.equal(
    requestUrl,
    "https://example.supabase.co/rest/v1/study_profiles?firebase_uid=eq.firebase%2Fuser&select=profile,source_revision&limit=1"
  );
  assert.deepEqual(result, { state: { gems: 20 }, sourceRevision: "42" });
});

test("only falls back when Supabase confirms a request was rejected before commit", async () => {
  assert.equal(canFallbackWrite(new SupabaseRequestError("quota", 402)), true);
  assert.equal(canFallbackWrite(new SupabaseRequestError("rate", 429)), true);
  assert.equal(canFallbackWrite(new SupabaseRequestError("timeout", 504, "TIMEOUT")), false);
  assert.equal(canFallbackWrite(new SupabaseRequestError("network", 0, "NETWORK")), false);
});

test("includes the network error code when Supabase connection fails", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  global.fetch = async () => {
    const cause = Object.assign(new Error("DNS lookup failed"), { code: "ENOTFOUND" });
    throw Object.assign(new TypeError("fetch failed"), { cause });
  };

  await assert.rejects(request("study_poll_stats"), (error) =>
    error instanceof SupabaseRequestError
      && error.code === "NETWORK"
      && error.message.includes("ENOTFOUND"));
});
