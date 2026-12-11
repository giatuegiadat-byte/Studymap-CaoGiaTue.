const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/score-pronunciation");

function installEnvironment(t, values) {
  const keys = [
    "GEMINI_API_KEY",
    "GEMINI_API_KEY_2",
    "GEMINI_API_KEY_3",
    "GEMINI_API_KEY_4",
    "GEMINI_API_KEY_5",
    "GROQ_API_KEY",
    "GROQ_API_KEY_1",
    "GROQ_API_KEY_2",
    "CLOUDFLARE_ACCOUNT_ID",
    "CLOUDFLARE_API_TOKEN"
  ];
  const originalEnvironment = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const originalFetch = global.fetch;
  for (const key of keys) {
    if (values[key]) process.env[key] = values[key];
    else delete process.env[key];
  }
  t.after(() => {
    for (const key of keys) {
      if (originalEnvironment[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnvironment[key];
    }
    global.fetch = originalFetch;
  });
}

function scoreResponse() {
  return {
    score: 88,
    pronunciation: 87,
    clarity: 90,
    rhythm: 86,
    transcript: "Hello world",
    wordIssues: [],
    feedback: "Tốt",
    practiceTip: "Tiếp tục luyện tập"
  };
}

function createRequest() {
  return {
    method: "POST",
    headers: {
      origin: "https://studymap.example",
      host: "studymap.example",
      "content-type": "application/json",
      "content-length": "200"
    },
    body: {
      referenceText: "Hello world",
      audio: "AQ==",
      mimeType: "audio/wav"
    }
  };
}

function createResponse() {
  return {
    statusCode: 0,
    body: null,
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test("pronunciation scoring switches to the next configured key after rate limiting", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key-1",
    GEMINI_API_KEY_2: "speech-key-2"
  });
  const requestKeys = [];
  global.fetch = async (_url, options) => {
    requestKeys.push(options.headers["x-goog-api-key"]);
    if (requestKeys.length === 1) {
      return {
        ok: false,
        status: 429,
        json: async () => ({ error: { message: "quota exceeded" } })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(scoreResponse()) }] } }]
      })
    };
  };

  const response = createResponse();
  await handler(createRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.deepEqual(requestKeys, ["speech-key-1", "speech-key-2"]);
  assert.equal(response.body.result.score, 88);
});

test("pronunciation scoring rotates keys across requests", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "round-robin-speech-a",
    GEMINI_API_KEY_2: "round-robin-speech-b"
  });
  const requestKeys = [];
  global.fetch = async (_url, options) => {
    requestKeys.push(options.headers["x-goog-api-key"]);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(scoreResponse()) }] } }]
      })
    };
  };

  await handler(createRequest(), createResponse());
  await handler(createRequest(), createResponse());

  assert.deepEqual(requestKeys, ["round-robin-speech-a", "round-robin-speech-b"]);
});

test("pronunciation scoring stops model retries when the only key is rate-limited", async (t) => {
  installEnvironment(t, { GEMINI_API_KEY: "speech-key-1" });
  let requestCount = 0;
  global.fetch = async () => {
    requestCount += 1;
    return {
      ok: false,
      status: 429,
      json: async () => ({ error: { message: "quota exceeded" } })
    };
  };

  const response = createResponse();
  await handler(createRequest(), response);

  assert.equal(response.statusCode, 503);
  assert.match(response.body.error, /đang giới hạn lượt chấm/);
  assert.equal(requestCount, 1);
});

test("uses Groq transcription only when Gemini omits transcript, preserving Gemini scores", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key",
    GROQ_API_KEY_1: "groq-transcription-key"
  });
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url.includes("generativelanguage.googleapis.com")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify({ ...scoreResponse(), transcript: "" }) }]
            }
          }]
        })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ text: "Hello world" })
    };
  };

  const response = createResponse();
  await handler(createRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.result.transcript, "Hello world");
  assert.equal(response.body.result.score, 88);
  assert.equal(requests.length, 2);
  assert.match(requests[1].url, /api\.groq\.com\/openai\/v1\/audio\/transcriptions/);
  assert.equal(requests[1].options.headers.Authorization, "Bearer groq-transcription-key");
  assert.equal(requests[1].options.body.get("model"), "whisper-large-v3-turbo");
  assert.equal(requests[1].options.body.get("language"), "en");
});

test("rotates the transcript fallback between Groq and Cloudflare", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key",
    GROQ_API_KEY_1: "groq-transcription-key",
    CLOUDFLARE_ACCOUNT_ID: "cloudflare-account",
    CLOUDFLARE_API_TOKEN: "cloudflare-token"
  });
  const transcriptionProviders = [];
  global.fetch = async (url) => {
    if (url.includes("generativelanguage.googleapis.com")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify({ ...scoreResponse(), transcript: "" }) }]
            }
          }]
        })
      };
    }
    transcriptionProviders.push(url.includes("api.groq.com") ? "groq" : "cloudflare");
    return url.includes("api.groq.com")
      ? { ok: true, status: 200, json: async () => ({ text: "Hello from Groq" }) }
      : {
        ok: true,
        status: 200,
        json: async () => ({ success: true, result: { text: "Hello from Cloudflare" } })
      };
  };

  const groqResponse = createResponse();
  const cloudflareResponse = createResponse();
  await handler(createRequest(), groqResponse);
  await handler(createRequest(), cloudflareResponse);

  assert.notEqual(transcriptionProviders[0], transcriptionProviders[1]);
  assert.deepEqual(
    [groqResponse.body.result.transcript, cloudflareResponse.body.result.transcript].sort(),
    ["Hello from Cloudflare", "Hello from Groq"].sort()
  );
  assert.equal(groqResponse.body.result.score, 88);
  assert.equal(cloudflareResponse.body.result.score, 88);
});
