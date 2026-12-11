const assert = require("node:assert/strict");
const { test } = require("node:test");
const handler = require("../api/score-pronunciation");
const studyApi = require("../api/study");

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
  const originalAuthenticate = studyApi.authenticate;
  for (const key of keys) {
    if (values[key]) process.env[key] = values[key];
    else delete process.env[key];
  }
  studyApi.authenticate = async (req) => req.headers.authorization === "Bearer valid-test-token"
    ? { user: { uid: "test-user" }, db: createRateLimitDatabase() }
    : null;
  t.after(() => {
    for (const key of keys) {
      if (originalEnvironment[key] === undefined) delete process.env[key];
      else process.env[key] = originalEnvironment[key];
    }
    global.fetch = originalFetch;
    studyApi.authenticate = originalAuthenticate;
  });
}

function createRateLimitDatabase() {
  const records = new Map();
  return {
    collection() {
      return {
        doc(id) {
          return { id };
        }
      };
    },
    async runTransaction(callback) {
      const updates = new Map();
      const result = await callback({
        get: async (reference) => ({
          exists: records.has(reference.id),
          data: () => records.get(reference.id)
        }),
        set: (reference, value) => updates.set(reference.id, value)
      });
      updates.forEach((value, key) => records.set(key, value));
      return result;
    }
  };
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

function createWavAudio() {
  const audio = Buffer.alloc(46);
  audio.write("RIFF", 0);
  audio.writeUInt32LE(38, 4);
  audio.write("WAVE", 8);
  audio.write("fmt ", 12);
  audio.writeUInt32LE(16, 16);
  audio.writeUInt16LE(1, 20);
  audio.writeUInt16LE(1, 22);
  audio.writeUInt32LE(16000, 24);
  audio.writeUInt32LE(32000, 28);
  audio.writeUInt16LE(2, 32);
  audio.writeUInt16LE(16, 34);
  audio.write("data", 36);
  audio.writeUInt32LE(2, 40);
  return audio.toString("base64");
}

function createRequest() {
  return {
    method: "POST",
    headers: {
      origin: "https://studymap.example",
      host: "studymap.example",
      "content-type": "application/json",
      "content-length": "200",
      authorization: "Bearer valid-test-token"
    },
    body: {
      referenceText: "Hello world",
      audio: createWavAudio(),
      mimeType: "audio/wav"
    }
  };
}

test("rejects non-WAV audio even when the request labels it as audio/wav", async (t) => {
  installEnvironment(t, {});
  const request = createRequest();
  request.body.audio = Buffer.from("not audio").toString("base64");
  global.fetch = async () => assert.fail("Invalid audio must not call AI providers.");

  const response = createResponse();
  await handler(request, response);

  assert.equal(response.statusCode, 400);
});

test("rejects speaking requests without a verified Firebase session", async (t) => {
  installEnvironment(t, {});
  const request = createRequest();
  delete request.headers.authorization;
  global.fetch = async () => assert.fail("Unauthenticated requests must not call AI providers.");

  const response = createResponse();
  await handler(request, response);

  assert.equal(response.statusCode, 401);
  assert.match(response.body.error, /đăng nhập/);
});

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
  assert.match(response.body.error, /đã thử Gemini/);
  assert.equal(requestCount, 4);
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
  assert.equal(response.body.result.assessmentMode, "audio");
  assert.equal(response.body.result.grammarScore, null);
  assert.equal(requests.length, 2);
  assert.match(requests[1].url, /api\.groq\.com\/openai\/v1\/audio\/transcriptions/);
  assert.equal(requests[1].options.headers.Authorization, "Bearer groq-transcription-key");
  assert.equal(requests[1].options.body.get("model"), "whisper-large-v3-turbo");
  assert.equal(requests[1].options.body.get("language"), "en");
});

test("alternates Groq Whisper keys across transcription fallback requests", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key",
    GROQ_API_KEY_1: "groq-transcription-key-1",
    GROQ_API_KEY_2: "groq-transcription-key-2"
  });
  const transcriptionKeys = [];
  global.fetch = async (url, options) => {
    if (url.includes("generativelanguage.googleapis.com")) {
      return { ok: false, status: 429, json: async () => ({ error: { message: "quota exceeded" } }) };
    }
    if (url.includes("/audio/transcriptions")) {
      transcriptionKeys.push(options.headers.Authorization);
      return { ok: true, status: 200, json: async () => ({ text: "I go to school" }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: JSON.stringify({
        score: 70,
        wordIssues: [],
        feedback: "Đang luyện theo transcript.",
        practiceTip: "Đọc chậm và rõ."
      }) } }] })
    };
  };

  await handler(createRequest(), createResponse());
  await handler(createRequest(), createResponse());

  assert.equal(transcriptionKeys.length, 2);
  assert.notEqual(transcriptionKeys[0], transcriptionKeys[1]);
});

test("tries Cloudflare transcription only after Groq transcription fails", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key",
    GROQ_API_KEY_1: "groq-transcription-key",
    CLOUDFLARE_ACCOUNT_ID: "cloudflare-account",
    CLOUDFLARE_API_TOKEN: "cloudflare-token"
  });
  const transcriptionProviders = [];
  let groqTranscriptionFails = false;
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
    if (url.includes("/audio/transcriptions")) {
      transcriptionProviders.push("groq");
      return groqTranscriptionFails
        ? { ok: false, status: 429, json: async () => ({}) }
        : { ok: true, status: 200, json: async () => ({ text: "Hello from Groq" }) };
    }
    transcriptionProviders.push("cloudflare");
    return {
      ok: true,
      status: 200,
      json: async () => ({ success: true, result: { text: "Hello from Cloudflare" } })
    };
  };

  const firstResponse = createResponse();
  await handler(createRequest(), firstResponse);
  groqTranscriptionFails = true;
  const secondResponse = createResponse();
  await handler(createRequest(), secondResponse);

  assert.deepEqual(transcriptionProviders, ["groq", "groq", "cloudflare"]);
  assert.deepEqual(
    [firstResponse.body.result.transcript, secondResponse.body.result.transcript].sort(),
    ["Hello from Cloudflare", "Hello from Groq"].sort()
  );
  assert.equal(firstResponse.body.result.score, 88);
  assert.equal(secondResponse.body.result.score, 88);
});

test("falls back from Gemini quota to Groq Whisper and transcript scoring without fake audio scores", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key",
    GROQ_API_KEY_1: "groq-whisper-key"
  });
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url.includes("generativelanguage.googleapis.com")) {
      return {
        ok: false,
        status: 429,
        json: async () => ({ error: { message: "quota exceeded" } })
      };
    }
    if (url.includes("/audio/transcriptions")) {
      return { ok: true, status: 200, json: async () => ({ text: "She go to school yesterday" }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 64,
              wordIssues: [{ word: "goes", heardAs: "go", tip: "Dùng went khi nói về hôm qua." }],
              feedback: "Transcript còn lỗi về thì động từ.",
              practiceTip: "Luyện thì quá khứ đơn."
            })
          }
        }]
      })
    };
  };

  const response = createResponse();
  await handler(createRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.result.assessmentMode, "transcript");
  assert.equal(response.body.result.grammarScore, 64);
  assert.equal(response.body.result.score, 64);
  assert.equal(response.body.result.pronunciation, null);
  assert.equal(response.body.result.clarity, null);
  assert.equal(response.body.result.rhythm, null);
  assert.equal(response.body.result.transcript, "She go to school yesterday");
  assert.doesNotMatch(JSON.stringify(response.body), /groq-whisper-key/);
  assert.equal(
    requests.find(({ url }) => url.includes("/audio/transcriptions")).options.headers.Authorization,
    "Bearer groq-whisper-key"
  );
  assert.equal(
    requests.find(({ url }) => url.includes("/chat/completions")).options.headers.Authorization,
    "Bearer groq-whisper-key"
  );
  assert.deepEqual(
    Object.keys(response.body.result).sort(),
    ["score", "pronunciation", "clarity", "rhythm", "transcript", "wordIssues",
      "feedback", "practiceTip", "assessmentMode", "grammarScore"].sort()
  );
  assert.ok(requests.findIndex(({ url }) => url.includes("/audio/transcriptions"))
    > requests.findLastIndex(({ url }) => url.includes("generativelanguage.googleapis.com")));
  assert.ok(requests.findIndex(({ url }) => url.includes("/chat/completions"))
    > requests.findIndex(({ url }) => url.includes("/audio/transcriptions")));
});

test("falls back to Cloudflare Whisper and Qwen after Groq transcript providers fail", async (t) => {
  installEnvironment(t, {
    GEMINI_API_KEY: "speech-key",
    GROQ_API_KEY_1: "groq-whisper-key-1",
    GROQ_API_KEY_2: "groq-whisper-key-2",
    CLOUDFLARE_ACCOUNT_ID: "cloudflare-account",
    CLOUDFLARE_API_TOKEN: "cloudflare-token"
  });
  const calls = [];
  const groqWhisperKeys = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.includes("generativelanguage.googleapis.com")) {
      return {
        ok: false,
        status: 429,
        json: async () => ({ error: { message: "quota exceeded" } })
      };
    }
    if (url.includes("/audio/transcriptions")) {
      groqWhisperKeys.push(options.headers.Authorization);
      return { ok: false, status: 429, json: async () => ({}) };
    }
    if (url.includes("whisper-large-v3-turbo")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, result: { text: "They were studying." } })
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        result: {
          response: JSON.stringify({
            score: 95,
            wordIssues: [],
            feedback: "Câu được nhận dạng đúng.",
            practiceTip: "Tiếp tục luyện tập."
          })
        }
      })
    };
  };

  const response = createResponse();
  await handler(createRequest(), response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.result.assessmentMode, "transcript");
  assert.equal(response.body.result.transcript, "They were studying.");
  assert.doesNotMatch(JSON.stringify(response.body), /groq-whisper-key|cloudflare-token/);
  assert.deepEqual(
    calls.filter(({ url }) => url.includes("/audio/transcriptions")).length,
    2
  );
  assert.deepEqual(groqWhisperKeys, ["Bearer groq-whisper-key-1", "Bearer groq-whisper-key-2"]);
  const cloudflareScoring = calls.find(({ url }) => url.includes("qwen3.8-27b"));
  assert.equal(cloudflareScoring.options.headers.Authorization, "Bearer cloudflare-token");
  assert.ok(calls.findIndex(({ url }) => url.includes("whisper-large-v3-turbo"))
    < calls.findIndex(({ url }) => url.includes("qwen3.8-27b")));
});
