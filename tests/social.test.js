const assert = require("node:assert/strict");
const { test } = require("node:test");
const { handleSocialAction, SocialRequestError } = require("../api/social");

const ENV_KEYS = [
  "SUPABASE_URL",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GROQ_API_KEY",
  "GROQ_API_KEY_1",
  "GROQ_API_KEY_2",
  "CLOUDFLARE_ACCOUNT_ID",
  "CLOUDFLARE_API_TOKEN"
];

function install(t, fetchMock, env = {}) {
  const previous = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  const originalFetch = global.fetch;
  for (const key of ENV_KEYS) {
    if (env[key]) process.env[key] = env[key];
    else delete process.env[key];
  }
  global.fetch = fetchMock;
  t.after(() => {
    for (const key of ENV_KEYS) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    global.fetch = originalFetch;
  });
}

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(data)
  };
}

const baseEnv = {
  SUPABASE_URL: "https://studymap-test.supabase.co",
  SUPABASE_SECRET_KEY: "test-server-secret"
};

test("searches exact names and exposes only minimal non-default public profiles", async (t) => {
  const urls = [];
  install(t, async (url) => {
    urls.push(String(url));
    if (String(url).includes("/rpc/")) return response({ ok: true });
    return response([
      { firebase_uid: "current-user", public_id: "00000000-0000-4000-8000-000000000001", profile: { displayName: "An Nguyễn", displayNameModerationVersion: 2 } },
      { firebase_uid: "default-user", public_id: "00000000-0000-4000-8000-000000000002", profile: { displayName: "Học sinh StudyMap", displayNameModerationVersion: 2 } },
      { firebase_uid: "target-user", public_id: "00000000-0000-4000-8000-000000000003", profile: { displayName: "An Nguyễn", displayNameModerationVersion: 2, grade: 8, avatar: "comet", email: "private@example.test" } }
    ]);
  }, baseEnv);

  const result = await handleSocialAction("current-user", "friends-search", { name: "An Nguyễn" });
  assert.equal(result.matches.length, 1);
  assert.deepEqual(result.matches[0], {
    id: "00000000-0000-4000-8000-000000000003",
    displayName: "An Nguyễn",
    grade: "8",
    avatar: "comet"
  });
  const searchUrl = new URL(urls[1]);
  assert.equal(searchUrl.searchParams.get("profile->>displayName"), 'eq."An Nguyễn"');
  assert.match(urls[0], /studymap_social_action/);
});

test("rejects malformed target IDs without contacting Supabase", async (t) => {
  let requests = 0;
  install(t, async () => {
    requests += 1;
    return response({ ok: true });
  }, baseEnv);

  await assert.rejects(
    handleSocialAction("current-user", "friends-request", { targetId: "not-a-uuid" }),
    (error) => error instanceof SocialRequestError && error.status === 400
  );
  assert.equal(requests, 0);
});

test("refuses abusive chat text before any database write", async (t) => {
  let requests = 0;
  install(t, async () => {
    requests += 1;
    return response({ ok: true });
  }, baseEnv);

  await assert.rejects(
    handleSocialAction("current-user", "chat-send", {
      targetId: "00000000-0000-4000-8000-000000000003",
      message: "dm"
    }),
    (error) => error instanceof SocialRequestError && error.status === 422
  );
  assert.equal(requests, 0);
});

test("fails closed when no chat moderation provider is configured", async (t) => {
  const calls = [];
  install(t, async (url, options) => {
    calls.push({ url: String(url), body: JSON.parse(options.body) });
    return response({ ok: true });
  }, baseEnv);

  await assert.rejects(
    handleSocialAction("current-user", "chat-send", {
      targetId: "00000000-0000-4000-8000-000000000003",
      message: "Chào bạn, cùng ôn bài nhé!"
    }),
    (error) => error instanceof SocialRequestError && error.status === 503
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.p_action, "limit-chat-send");
});

test("moderates a clean message before requesting the server-only storage RPC", async (t) => {
  const calls = [];
  install(t, async (url, options) => {
    calls.push(String(url));
    if (String(url).includes("groq.com")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({ allowed: true, category: "clean", confidence: 99 })
            }
          }]
        })
      };
    }
    return response({ ok: true });
  }, { ...baseEnv, GROQ_API_KEY_1: "chat-test-key" });

  const result = await handleSocialAction("current-user", "chat-send", {
    targetId: "00000000-0000-4000-8000-000000000003",
    messageId: "00000000-0000-4000-8000-000000000004",
    message: "Chào bạn, cùng ôn bài nhé!"
  });
  assert.equal(result.ok, true);
  assert.equal(calls.length, 3);
  assert.match(calls[0], /rpc\/studymap_social_action/);
  assert.match(calls[1], /groq\.com/);
  assert.match(calls[2], /rpc\/studymap_social_action/);
});
