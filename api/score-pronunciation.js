const { rotateApiKeys } = require("./gemini-key-pool");

const MAX_AUDIO_BYTES = 2.8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["audio/wav"]);
const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3-flash-preview",
  "gemini-3.5-flash"
];
const GEMINI_TIMEOUT_MS = 10000;
const GEMINI_TOTAL_TIMEOUT_MS = 50000;
const SPEECH_TRANSCRIPTION_TIMEOUT_MS = 2500;
const GROQ_TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";
const CLOUDFLARE_TRANSCRIPTION_MODEL = "@cf/openai/whisper-large-v3-turbo";
let transcriptionProviderStartIndex = 0;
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
  const groqKeys = [
    process.env.GROQ_API_KEY_1,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY
  ].filter(Boolean);
  const providers = groqKeys.map((apiKey) => () =>
    transcribeWithGroq(audioBuffer, referenceText, apiKey));
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    providers.push(() => transcribeWithCloudflare(audio, referenceText));
  }
  if (!providers.length) return "";

  const startIndex = transcriptionProviderStartIndex % providers.length;
  transcriptionProviderStartIndex = (transcriptionProviderStartIndex + 1) % providers.length;
  for (let offset = 0; offset < providers.length; offset += 1) {
    const transcript = await providers[(startIndex + offset) % providers.length]();
    if (transcript) return transcript;
  }
  return "";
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
  if (!apiKeys.length) {
    return sendJson(res, 503, { error: "Dịch vụ chấm phát âm chưa được cấu hình trên máy chủ." });
  }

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
  if (!audioBuffer.length || audioBuffer.length > MAX_AUDIO_BYTES
    || audioBuffer.toString("base64") !== audio) {
    return sendJson(res, 413, { error: "Bản ghi không hợp lệ hoặc vượt quá giới hạn dung lượng." });
  }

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
        console.error("Gemini pronunciation quota was exceeded for all configured keys:", status);
        return sendJson(res, 503, {
          error: "Gemini đang giới hạn lượt chấm. Hãy đợi một chút rồi thử lại nhé."
        });
      }
      if (([500, 502, 503, 504].includes(status) || isHighDemand)
        && keyIndex < apiKeys.length - 1) {
        lastFailure = { status };
        console.warn("Gemini pronunciation is temporarily unavailable; switching API key:", status);
        break;
      }
      if (!isTransient) {
        console.error("Gemini pronunciation API returned a non-retryable status:", status);
        return sendJson(res, 502, {
          error: "Gemini từ chối bản ghi. Hãy thử ghi âm lại; nếu lỗi tiếp diễn, kiểm tra cấu hình API."
        });
      }
      lastFailure = { status };
      console.warn("Gemini pronunciation model unavailable; trying fallback:", model, status);
    }
    if (modelUsed) break;
  }

  if (!modelUsed) {
    if (lastFailure?.status === 404) {
      return sendJson(res, 503, {
        error: "Các model Gemini dự phòng hiện không khả dụng cho API key này. Hãy kiểm tra quyền model trong Google AI Studio."
      });
    }
    console.error("All Gemini pronunciation models failed.", lastFailure?.name || lastFailure?.status || "unknown");
    return sendJson(res, 503, {
      error: "Gemini đang quá tải hoặc tạm thời mất kết nối. Hệ thống đã thử các model dự phòng; vui lòng đợi một chút rồi ghi âm lại."
    });
  }

  const resultText = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
  if (!resultText) {
    return sendJson(res, 502, { error: "Gemini không trả về kết quả. Hãy thử ghi âm lại." });
  }

  let result;
  try {
    result = JSON.parse(resultText);
  } catch {
    console.error("Gemini pronunciation response was not valid JSON.");
    return sendJson(res, 502, { error: "Kết quả từ Gemini không đúng định dạng. Hãy thử lại." });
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
    return sendJson(res, 502, { error: "Gemini trả về dữ liệu chấm không hợp lệ. Hãy thử lại." });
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
      practiceTip: result.practiceTip
    }
  });
};
