const { rotateApiKeys } = require("./_gemini-key-pool");
const { randomInt } = require("node:crypto");
const studyApi = require("./study");
const { consumeAiRateLimit } = require("./rate-limit");

const MAX_AUDIO_BYTES = 2.8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["audio/wav"]);
const GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
  "gemini-4-carbon"
];
const GEMINI_TIMEOUT_MS = 10000;
const GEMINI_TOTAL_TIMEOUT_MS = 35000;
const SPEECH_TRANSCRIPTION_TIMEOUT_MS = 2500;
const SPEECH_TEXT_SCORE_TIMEOUT_MS = 4000;
const GROQ_TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";
const GROQ_TEXT_SCORE_MODEL = "openai/gpt-oss-20b";
const CLOUDFLARE_TRANSCRIPTION_MODEL = "@cf/openai/whisper-large-v3-turbo";
const CLOUDFLARE_TEXT_SCORE_MODEL = "@cf/qwen/qwen3.8-27b";
let transcriptionStartIndex = randomInt(2);
let transcriptScoringStartIndex = randomInt(2);
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    score: { type: "INTEGER" },
    pronunciation: { type: "INTEGER" },
    clarity: { type: "INTEGER" },
    rhythm: { type: "INTEGER" },
    transcript: { type: "STRING" },
    wordIssues: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          word: { type: "STRING" },
          heardAs: { type: "STRING" },
          tip: { type: "STRING" }
        },
        required: ["word", "heardAs", "tip"]
      }
    },
    feedback: { type: "STRING" },
    practiceTip: { type: "STRING" }
  },
  required: [
    "score",
    "pronunciation",
    "clarity",
    "rhythm",
    "transcript",
    "wordIssues",
    "feedback",
    "practiceTip"
  ]
};

function sendJson(res, status, body) {
  res.status(status).json(body);
}

function isValidScore(value) {
  return Number.isInteger(value) && value >= 0 && value <= 100;
}

function isValidWavBuffer(buffer) {
  if (buffer.length < 44
    || buffer.toString("ascii", 0, 4) !== "RIFF"
    || buffer.toString("ascii", 8, 12) !== "WAVE") {
    return false;
  }

  const riffEnd = buffer.readUInt32LE(4) + 8;
  if (riffEnd > buffer.length || riffEnd < 12) return false;

  let hasFormat = false;
  let hasAudioData = false;
  let offset = 12;
  while (offset + 8 <= riffEnd) {
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkEnd = offset + 8 + chunkSize;
    if (chunkEnd > riffEnd) return false;

    const chunkName = buffer.toString("ascii", offset, offset + 4);
    if (chunkName === "fmt " && chunkSize >= 16) hasFormat = true;
    if (chunkName === "data" && chunkSize > 0) hasAudioData = true;

    offset = chunkEnd + (chunkSize % 2);
    if (offset > riffEnd) return false;
  }

  return hasFormat && hasAudioData;
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin !== "string" || typeof host !== "string") return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase()
      && (parsedOrigin.protocol === "https:"
        || parsedOrigin.hostname === "localhost"
        || parsedOrigin.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

async function transcribeWithGroq(audioBuffer, referenceText, apiKey) {
  const formData = new FormData();
  formData.append("file", new Blob([audioBuffer], { type: "audio/wav" }), "speech.wav");
  formData.append("model", GROQ_TRANSCRIPTION_MODEL);
  formData.append("language", "en");
  formData.append("response_format", "json");
  formData.append("prompt", referenceText);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SPEECH_TRANSCRIPTION_TIMEOUT_MS);
  try {
    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData
    });
    const payload = await response.json();
    if (!response.ok) {
      console.warn("Groq speech transcription fallback failed:", response.status);
      return "";
    }
    return typeof payload.text === "string" ? payload.text.trim() : "";
  } catch (error) {
    console.warn("Groq speech transcription fallback failed:", error.name);
    return "";
  } finally {
    clearTimeout(timeout);
  }
}

async function transcribeWithCloudflare(audio, referenceText) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) return "";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SPEECH_TRANSCRIPTION_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CLOUDFLARE_TRANSCRIPTION_MODEL}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiToken}`
        },
        body: JSON.stringify({
          audio,
          task: "transcribe",
          language: "en",
          initial_prompt: referenceText
        })
      }
    );
    const payload = await response.json();
    if (!response.ok || payload?.success === false) {
      console.warn("Cloudflare speech transcription fallback failed:", response.status);
      return "";
    }
    const transcript = payload?.result?.text || payload?.result?.transcription_info?.text;
    return typeof transcript === "string" ? transcript.trim() : "";
  } catch (error) {
    console.warn("Cloudflare speech transcription fallback failed:", error.name);
    return "";
  } finally {
    clearTimeout(timeout);
  }
}

async function transcribeWithFallback(audioBuffer, audio, referenceText) {
  const groqKeys = [...new Set([
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    !process.env.GROQ_API_KEY_1 && !process.env.GROQ_API_KEY_2
      ? process.env.GROQ_API_KEY
      : null
  ].filter(Boolean))];
  const keyCount = groqKeys.length;
  const startIndex = keyCount ? transcriptionStartIndex % keyCount : 0;
  transcriptionStartIndex = (transcriptionStartIndex + 1) % Math.max(keyCount, 1);
  const orderedGroqKeys = groqKeys.length
    ? [...groqKeys.slice(startIndex), ...groqKeys.slice(0, startIndex)]
    : [];
  const providers = orderedGroqKeys.map((apiKey) => () =>
    transcribeWithGroq(audioBuffer, referenceText, apiKey));
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    providers.push(() => transcribeWithCloudflare(audio, referenceText));
  }
  if (!providers.length) return "";

  for (const provider of providers) {
    const transcript = await provider();
    if (transcript) return transcript;
  }
  return "";
}

function parseTranscriptScore(text) {
  if (typeof text !== "string" || !text.trim()) return null;
  try {
    const result = JSON.parse(text);
    if (!isValidScore(result.score)
      || typeof result.feedback !== "string" || result.feedback.length > 2000
      || typeof result.practiceTip !== "string" || result.practiceTip.length > 1000
      || !Array.isArray(result.wordIssues)
      || !result.wordIssues.every((item) => item
        && typeof item.word === "string" && item.word.length <= 100
        && typeof item.heardAs === "string" && item.heardAs.length <= 100
        && typeof item.tip === "string" && item.tip.length <= 500)) {
      return null;
    }
    return {
      score: result.score,
      pronunciation: null,
      clarity: null,
      rhythm: null,
      transcript: "",
      wordIssues: result.wordIssues.slice(0, 8),
      feedback: result.feedback,
      practiceTip: result.practiceTip,
      assessmentMode: "transcript",
      grammarScore: result.score
    };
  } catch {
    return null;
  }
}

function makeTranscriptScoringPrompt(referenceText, transcript) {
  return [
    "Assess an English learner's recognized transcript against the expected sentence.",
    `Expected sentence: ${JSON.stringify(referenceText)}`,
    `Recognized transcript: ${JSON.stringify(transcript)}`,
    "Score grammar and word accuracy from 0 to 100. Do not assess pronunciation, accent, clarity, or rhythm because you only have text.",
    "List up to 8 meaningful missing, changed, or grammatically incorrect words in wordIssues. Use the expected word in word, the recognized form (or empty string if missing) in heardAs, and give a short Vietnamese correction tip.",
    "Write feedback and practiceTip in Vietnamese. Explain that this is a transcript-based assessment and cannot judge pronunciation.",
    "Return only JSON with score (integer 0-100), wordIssues (array of {word, heardAs, tip}), feedback (string), and practiceTip (string)."
  ].join("\n");
}

async function scoreTranscriptWithGroq(referenceText, transcript, apiKey) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SPEECH_TEXT_SCORE_TIMEOUT_MS);
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: GROQ_TEXT_SCORE_MODEL,
        messages: [
          { role: "system", content: "You are a careful English teacher. Return only the requested JSON." },
          { role: "user", content: makeTranscriptScoringPrompt(referenceText, transcript) }
        ],
        temperature: 0,
        max_completion_tokens: 700,
        response_format: { type: "json_object" }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      console.warn("Groq transcript scoring failed; trying fallback:", response.status);
      return null;
    }
    return parseTranscriptScore(payload?.choices?.[0]?.message?.content);
  } catch (error) {
    console.warn("Groq transcript scoring failed; trying fallback:", error.name);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function scoreTranscriptWithCloudflare(referenceText, transcript) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SPEECH_TEXT_SCORE_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CLOUDFLARE_TEXT_SCORE_MODEL}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiToken}`
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: "You are a careful English teacher. Return only the requested JSON." },
            { role: "user", content: makeTranscriptScoringPrompt(referenceText, transcript) }
          ],
          temperature: 0,
          max_tokens: 700,
          response_format: { type: "json_object" }
        })
      }
    );
    const payload = await response.json();
    if (!response.ok || payload?.success === false) {
      console.warn("Cloudflare transcript scoring failed:", response.status);
      return null;
    }
    const resultText = payload?.result?.response
      || payload?.result?.choices?.[0]?.message?.content;
    return parseTranscriptScore(resultText);
  } catch (error) {
    console.warn("Cloudflare transcript scoring failed:", error.name);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function scoreTranscriptWithFallback(referenceText, transcript) {
  const groqKeys = [...new Set([
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    !process.env.GROQ_API_KEY_1 && !process.env.GROQ_API_KEY_2
      ? process.env.GROQ_API_KEY
      : null
  ].filter(Boolean))];
  if (groqKeys.length) {
    const startIndex = transcriptScoringStartIndex % groqKeys.length;
    transcriptScoringStartIndex = (transcriptScoringStartIndex + 1) % groqKeys.length;
    const orderedKeys = [
      ...groqKeys.slice(startIndex),
      ...groqKeys.slice(0, startIndex)
    ];
    for (const apiKey of orderedKeys) {
      const result = await scoreTranscriptWithGroq(referenceText, transcript, apiKey);
      if (result) return { ...result, transcript };
    }
  }
  const result = await scoreTranscriptWithCloudflare(referenceText, transcript);
  return result ? { ...result, transcript } : null;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Phương thức không được hỗ trợ." });
  }
  if (!isSameOrigin(req)) {
    return sendJson(res, 403, { error: "Yêu cầu không cùng nguồn với StudyMap." });
  }
  if (!req.headers["content-type"]?.startsWith("application/json")) {
    return sendJson(res, 415, { error: "Yêu cầu phải sử dụng application/json." });
  }
  const apiKeys = rotateApiKeys([
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5
  ].filter(Boolean), "pronunciation");

  const contentLength = Number(req.headers["content-length"] || 0);
  if (contentLength > 4.2 * 1024 * 1024) {
    return sendJson(res, 413, { error: "Bản ghi quá lớn. Hãy đọc câu ngắn hơn." });
  }

  const { referenceText, audio, mimeType } = req.body || {};
  if (typeof referenceText !== "string" || !referenceText.trim() || referenceText.length > 600
    || typeof audio !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(audio)
    || typeof mimeType !== "string" || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return sendJson(res, 400, { error: "Dữ liệu ghi âm hoặc câu mẫu không hợp lệ." });
  }

  const audioBuffer = Buffer.from(audio, "base64");
  if (!audioBuffer.length
    || audioBuffer.toString("base64") !== audio
    || !isValidWavBuffer(audioBuffer)) {
    return sendJson(res, 400, { error: "Bản ghi không đúng định dạng WAV hợp lệ." });
  }
  if (audioBuffer.length > MAX_AUDIO_BYTES) {
    return sendJson(res, 413, { error: "Bản ghi không hợp lệ hoặc vượt quá giới hạn dung lượng." });
  }

  let session;
  try {
    session = await studyApi.authenticate(req);
  } catch (error) {
    console.error("Không xác thực được phiên chấm phát âm:", error);
    return sendJson(res, 503, { error: "Dịch vụ xác thực tạm thời không khả dụng." });
  }
  if (!session) {
    return sendJson(res, 401, { error: "Hãy đăng nhập để sử dụng tính năng chấm phát âm." });
  }

  let rateLimitAllowed;
  try {
    rateLimitAllowed = await consumeAiRateLimit(
      session.db,
      req,
      session.user.uid,
      "score-pronunciation",
      5,
      60_000
    );
  } catch (error) {
    console.error("Không kiểm tra được giới hạn chấm phát âm:", error);
    return sendJson(res, 503, { error: "Không thể kiểm tra giới hạn yêu cầu. Vui lòng thử lại sau." });
  }
  if (!rateLimitAllowed) {
    return sendJson(res, 429, { error: "Bạn đã chấm quá nhiều lần trong một phút. Hãy thử lại sau nhé." });
  }

  const respondWithTranscriptFallback = async () => {
    const transcript = await transcribeWithFallback(audioBuffer, audio, referenceText.trim());
    if (transcript) {
      const result = await scoreTranscriptWithFallback(referenceText.trim(), transcript);
      if (result) return sendJson(res, 200, { result });
    }
    return sendJson(res, 503, {
      error: "Hiện chưa thể chấm bản ghi. Hệ thống đã thử Gemini và các dịch vụ transcript dự phòng; vui lòng thử lại sau."
    });
  };

  const prompt = [
    "Hãy đánh giá bản ghi âm của học sinh đang đọc câu mẫu tiếng Anh được cung cấp.",
    `Câu mẫu: "${referenceText.trim()}"`,
    "Chấm điểm phát âm tổng quát từ 0 đến 100, đồng thời cho điểm pronunciation, clarity, rhythm.",
    "Đánh giá dựa trên âm thanh thực tế và mức độ đọc đúng câu mẫu; không suy đoán lỗi nếu âm thanh không đủ rõ.",
    "Không trừ điểm chỉ vì giọng vùng miền hoặc khác biệt giọng Anh-Mỹ/Anh-Anh.",
    "Viết feedback, practiceTip và tip bằng tiếng Việt; wordIssues chỉ liệt kê tối đa 8 từ thực sự cần luyện.",
    "Nếu không nghe rõ, hãy phản ánh trung thực trong transcript và feedback, không tự bịa lời nói."
  ].join("\n");

  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{
        text: "Bạn là giáo viên tiếng Anh thân thiện, công tâm, chuyên hướng dẫn phát âm cho học sinh. Chấm theo âm thanh, không đánh đồng nhận dạng từ với chất lượng phát âm. Trả về nội dung theo đúng JSON schema được yêu cầu."
      }]
    },
    contents: [{
      role: "user",
      parts: [
        { text: prompt },
        { inlineData: { mimeType, data: audio } }
      ]
    }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA
    }
  });
  let geminiResponse = null;
  let payload = null;
  let modelUsed = "";
  let lastFailure = null;
  let shouldStopGemini = false;
  const deadline = Date.now() + GEMINI_TOTAL_TIMEOUT_MS;
  for (const [keyIndex, apiKey] of apiKeys.entries()) {
    for (const model of GEMINI_MODELS) {
      const remainingTime = deadline - Date.now();
      if (remainingTime <= 0) break;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), Math.min(GEMINI_TIMEOUT_MS, remainingTime));
      try {
        geminiResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: requestBody
          }
        );
        payload = await geminiResponse.json();
      } catch (error) {
        lastFailure = error;
        console.warn("Gemini pronunciation model request failed; trying fallback:", model, error.name);
        if (keyIndex < apiKeys.length - 1) {
          console.warn("Switching pronunciation API key after a network failure.");
          break;
        }
        continue;
      } finally {
        clearTimeout(timeout);
      }

      if (geminiResponse.ok) {
        modelUsed = model;
        break;
      }

      const status = geminiResponse.status;
      const upstreamMessage = payload?.error?.message;
      const isHighDemand = typeof upstreamMessage === "string"
        && /high demand|overload|temporarily unavailable/i.test(upstreamMessage);
      const isTransient = [404, 429, 500, 502, 503, 504].includes(status) || isHighDemand;
      if (status === 401 || status === 403) {
        lastFailure = { status };
        console.warn("Gemini rejected a pronunciation API key; trying the next key:", status);
        break;
      }
      if (status === 429) {
        lastFailure = { status };
        if (keyIndex < apiKeys.length - 1) {
          console.warn("Gemini pronunciation quota was exceeded; switching API key:", status);
          break;
        }
        console.warn("Gemini pronunciation quota was exceeded for this key; trying other models:", status);
        continue;
      }
      if (([500, 502, 503, 504].includes(status) || isHighDemand)
        && keyIndex < apiKeys.length - 1) {
        lastFailure = { status };
        console.warn("Gemini pronunciation is temporarily unavailable; switching API key:", status);
        break;
      }
      if (!isTransient) {
        console.error("Gemini pronunciation API returned a non-retryable status:", status);
        lastFailure = { status };
        shouldStopGemini = true;
        break;
      }
      lastFailure = { status };
      console.warn("Gemini pronunciation model unavailable; trying fallback:", model, status);
    }
    if (modelUsed) break;
    if (shouldStopGemini) break;
  }

  if (!modelUsed) {
    console.warn("Gemini could not score pronunciation; trying transcript-only fallback.",
      lastFailure?.name || lastFailure?.status || (apiKeys.length ? "unknown" : "no-key"));
  }

  if (!modelUsed) {
    return respondWithTranscriptFallback();
  }

  const resultText = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
  if (!resultText) {
    console.warn("Gemini pronunciation response was empty; trying transcript-only fallback.");
    return respondWithTranscriptFallback();
  }

  let result;
  try {
    result = JSON.parse(resultText);
  } catch {
    console.warn("Gemini pronunciation response was not valid JSON; trying transcript-only fallback.");
    return respondWithTranscriptFallback();
  }

  const isValidText = (value, maxLength) =>
    typeof value === "string" && value.length <= maxLength;
  if (!isValidScore(result.score) || !isValidScore(result.pronunciation)
    || !isValidScore(result.clarity) || !isValidScore(result.rhythm)
    || !isValidText(result.transcript, 1000)
    || !isValidText(result.feedback, 2000)
    || !isValidText(result.practiceTip, 1000)
    || !Array.isArray(result.wordIssues)
    || !result.wordIssues.every((item) => item
      && isValidText(item.word, 100)
      && isValidText(item.heardAs, 100)
      && isValidText(item.tip, 500))) {
    console.warn("Gemini pronunciation response was invalid; trying transcript-only fallback.");
    return respondWithTranscriptFallback();
  }

  if (!result.transcript.trim()) {
    result.transcript = await transcribeWithFallback(audioBuffer, audio, referenceText.trim());
  }

  return sendJson(res, 200, {
    result: {
      score: result.score,
      pronunciation: result.pronunciation,
      clarity: result.clarity,
      rhythm: result.rhythm,
      transcript: result.transcript,
      wordIssues: result.wordIssues.slice(0, 8),
      feedback: result.feedback,
      practiceTip: result.practiceTip,
      assessmentMode: "audio",
      grammarScore: null
    }
  });
};
