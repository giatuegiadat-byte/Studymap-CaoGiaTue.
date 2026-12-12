const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  DISABLED_CHAT_ACTIONS,
  SOCIAL_ACTIONS,
  handleSocialAction,
  SocialRequestError
} = require("../api/social");

const ENV_KEYS = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"];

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

test("keeps friend actions enabled and disables legacy chat actions", () => {
  assert.ok(SOCIAL_ACTIONS.has("friends-list"));
  assert.deepEqual([...DISABLED_CHAT_ACTIONS].sort(), [
    "chat-messages",
    "chat-report",
    "chat-send"
  ]);
  for (const action of DISABLED_CHAT_ACTIONS) {
    assert.equal(SOCIAL_ACTIONS.has(action), false);
  }
});
