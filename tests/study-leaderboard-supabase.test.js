const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");
const handler = require("../api/study");

const originalUrl = process.env.SUPABASE_URL;
const originalSecret = process.env.SUPABASE_SECRET_KEY;
const originalServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
const originalFirebaseAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
const originalFirebaseAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
const originalFetch = global.fetch;

afterEach(() => {
  if (originalUrl === undefined) delete process.env.SUPABASE_URL;
  else process.env.SUPABASE_URL = originalUrl;
  if (originalSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
  else process.env.SUPABASE_SECRET_KEY = originalSecret;
  if (originalServiceRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  else process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceRole;
  if (originalFirebaseAccount === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT;
  else process.env.FIREBASE_SERVICE_ACCOUNT = originalFirebaseAccount;
  if (originalFirebaseAccountBase64 === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  else process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 = originalFirebaseAccountBase64;
  global.fetch = originalFetch;
});

test("serves populated leaderboard from Supabase without initializing Firebase", async () => {
  process.env.SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SECRET_KEY = "server-secret";
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  delete process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  let requestUrl;
  global.fetch = async (url) => {
    requestUrl = url;
    return new Response(JSON.stringify([{
      firebase_uid: "student-1",
      display_name: "Linh",
      grade: "7",
      avatar: "comet",
      pet: "",
      frame: "",
      points: 120,
      updated_at: "2026-12-12T10:00:00.000Z"
    }]), { status: 200 });
  };

  const response = {
    headers: {},
    statusCode: 0,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  await handler({
    method: "POST",
    headers: {
      host: "studymap.example",
      origin: "https://studymap.example",
      "content-type": "application/json"
    },
    body: { action: "leaderboard", scope: "7" }
  }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.entries.length, 1);
  assert.equal(response.body.entries[0].displayName, "Linh");
  assert.match(requestUrl, /study_leaderboard_entries\?/);
});
