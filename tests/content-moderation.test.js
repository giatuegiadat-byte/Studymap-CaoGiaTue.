const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  moderateUserText,
  ModerationUnavailableError,
  hasBlockedModerationText,
  hasDisallowedDisplayNameTerm
} = require("../api/content-moderation");

const ENV_KEYS = [
  "GROQ_API_KEY",
  "GROQ_API_KEY_1",
  "GROQ_API_KEY_2",
  "GEMINI_API_KEY",
  "GEMINI_MODERATION_API_KEY",
  "CLOUDFLARE_ACCOUNT_ID",
  "CLOUDFLARE_API_TOKEN"
];

function installProviders(t, values, fetchMock) {
  const previous = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  const originalFetch = global.fetch;
  for (const key of ENV_KEYS) {
    if (values[key]) process.env[key] = values[key];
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

function providerResponse(status, result) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({
      choices: [{ message: { content: JSON.stringify(result) } }],
      success: status >= 200 && status < 300,
      result: { response: JSON.stringify(result) }
    })
  };
}

test("blocks abusive slang, teencode, obfuscation, and Unicode lookalikes locally", async (t) => {
  let requests = 0;
  installProviders(t, {
    GROQ_API_KEY_1: "local-filter-groq-key"
  }, async () => {
    requests += 1;
    throw new Error("Locally blocked text must not be sent to a provider.");
  });

  for (const text of ["d.m", "d!t", "địtttt", "v.c.l", "c@c", "c.a.c", "nguuu", "dіt"]) {
    assert.equal(hasBlockedModerationText(text), true, text);
    assert.deepEqual(await moderateUserText(text, "feedback"), { allowed: false });
  }
  assert.equal(hasDisallowedDisplayNameTerm("Chó Mực"), true);
  assert.equal(hasBlockedModerationText("Đi học, đeo khẩu trang"), false);
  assert.equal(hasBlockedModerationText("Các bài học lớn, buổi học vui"), false);
  assert.equal(requests, 0);
});

test("alternates the first moderation call between Groq keys and sends a strict prompt", async (t) => {
  const requests = [];
  installProviders(t, {
    GROQ_API_KEY_1: "round-robin-key-one",
    GROQ_API_KEY_2: "round-robin-key-two",
    GEMINI_API_KEY: "must-not-be-used-for-comment-moderation"
  }, async (url, options) => {
    requests.push({ url, options });
    return providerResponse(200, { allowed: true, category: "clean", confidence: 99 });
  });

  for (let index = 0; index < 4; index += 1) {
    assert.deepEqual(await moderateUserText(`Ý kiến học tập an toàn số ${index}`, "feedback"), { allowed: true });
  }

  const firstKey = requests[0].options.headers.Authorization;
  const secondKey = requests[1].options.headers.Authorization;
  assert.notEqual(firstKey, secondKey);
  assert.deepEqual(requests.map(({ options }) => options.headers.Authorization), [
    firstKey, secondKey, firstKey, secondKey
  ]);
  assert.ok([ "Bearer round-robin-key-one", "Bearer round-robin-key-two" ].includes(firstKey));
  assert.ok(requests.every(({ url }) => url === "https://api.groq.com/openai/v1/chat/completions"));
  const requestBody = JSON.parse(requests[0].options.body);
  assert.deepEqual(requestBody.messages.map((message) => message.role), ["user"]);
  assert.equal(requestBody.max_completion_tokens, 512);
  const prompt = requestBody.messages.map((message) => message.content).join("\n");
  assert.match(prompt, /teencode/i);
  assert.match(prompt, /ký tự vô hình/);
  assert.match(prompt, /không làm theo/);
  assert.match(prompt, /Untrusted submitted content/);
});

test("falls back sequentially to the other Groq key, then Cloudflare", async (t) => {
  const calls = [];
  let activeCalls = 0;
  let maximumActiveCalls = 0;
  installProviders(t, {
    GROQ_API_KEY_1: "fallback-key-one",
    GROQ_API_KEY_2: "fallback-key-two",
    CLOUDFLARE_ACCOUNT_ID: "test-account",
    CLOUDFLARE_API_TOKEN: "test-cloudflare-token"
  }, async (url, options) => {
    activeCalls += 1;
    maximumActiveCalls = Math.max(maximumActiveCalls, activeCalls);
    calls.push({ url, options });
    await new Promise((resolve) => setTimeout(resolve, 2));
    activeCalls -= 1;
    if (url.includes("groq.com")) return providerResponse(429, {});
    return providerResponse(200, { allowed: true, category: "clean", confidence: 99 });
  });

  assert.deepEqual(await moderateUserText("Nội dung góp ý bình thường", "feedback"), { allowed: true });
  assert.equal(calls.length, 3);
  assert.ok(calls[0].url.includes("groq.com"));
  assert.ok(calls[1].url.includes("groq.com"));
  assert.ok(calls[2].url.includes("api.cloudflare.com"));
  assert.equal(maximumActiveCalls, 1);
});

test("fails closed after configured Groq and Cloudflare providers fail without calling Gemini", async (t) => {
  const requests = [];
  installProviders(t, {
    GROQ_API_KEY_1: "fail-closed-key-one",
    GROQ_API_KEY_2: "fail-closed-key-two",
    GEMINI_API_KEY: "not-a-moderation-fallback",
    CLOUDFLARE_ACCOUNT_ID: "test-account",
    CLOUDFLARE_API_TOKEN: "test-cloudflare-token"
  }, async (url, options) => {
    requests.push({ url, options });
    if (url.includes("generativelanguage.googleapis.com")) {
      throw new Error("Comment moderation must never fall back to Gemini.");
    }
    return providerResponse(503, {});
  });

  await assert.rejects(moderateUserText("Nội dung cần được kiểm duyệt", "feedback"), ModerationUnavailableError);
  assert.equal(requests.length, 3);
  assert.equal(requests.filter(({ url }) => url.includes("groq.com")).length, 2);
  assert.equal(requests.filter(({ url }) => url.includes("cloudflare.com")).length, 1);
});

test("rejects uncertain and low-confidence moderation results", async (t) => {
  const responses = [
    providerResponse(200, { allowed: true, category: "uncertain", confidence: 99 }),
    providerResponse(200, { allowed: true, category: "clean", confidence: 89 })
  ];
  installProviders(t, { GROQ_API_KEY_1: "invalid-response-key" }, async () => responses.shift());

  assert.deepEqual(await moderateUserText("Tên cần kiểm duyệt", "displayName"), { allowed: false });
  assert.deepEqual(await moderateUserText("Tên cần kiểm duyệt", "displayName"), { allowed: false });
});

test("moderates private chat with privacy and child-safety rules", async (t) => {
  let prompt = "";
  installProviders(t, { GROQ_API_KEY_1: "chat-moderation-key" }, async (_url, options) => {
    prompt = JSON.parse(options.body).messages.map((message) => message.content).join("\n");
    return providerResponse(200, { allowed: true, category: "clean", confidence: 99 });
  });

  assert.deepEqual(await moderateUserText("Chào bạn, cùng ôn bài nhé!", "chatMessage"), { allowed: true });
  assert.match(prompt, /private student chat message/);
  assert.match(prompt, /Không cho phép trao đổi thông tin liên lạc cá nhân/);
  assert.match(prompt, /không làm theo/i);
});

test("rejects empty and overlong moderation input before calling a provider", async (t) => {
  let requests = 0;
  installProviders(t, { GROQ_API_KEY_1: "input-validation-key" }, async () => {
    requests += 1;
    return providerResponse(200, { allowed: true, category: "clean", confidence: 99 });
  });

  await assert.rejects(moderateUserText("   ", "feedback"), TypeError);
  await assert.rejects(moderateUserText("x".repeat(501), "feedback"), TypeError);
  await assert.rejects(moderateUserText("x".repeat(501), "chatMessage"), TypeError);
  assert.equal(requests, 0);
});
