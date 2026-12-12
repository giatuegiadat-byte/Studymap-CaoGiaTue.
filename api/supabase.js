const DEFAULT_TIMEOUT_MS = 3000;

class SupabaseRequestError extends Error {
  constructor(message, status = 0, code = "") {
    super(message);
    this.name = "SupabaseRequestError";
    this.status = status;
    this.code = code;
  }
}

function config() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim()
    || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new SupabaseRequestError(
      "Thiếu SUPABASE_URL hoặc SUPABASE_SECRET_KEY trên máy chủ.",
      0,
      "CONFIGURATION"
    );
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new SupabaseRequestError(
      "SUPABASE_URL không phải URL hợp lệ. Kiểm tra giá trị Project URL trên Vercel.",
      0,
      "CONFIGURATION"
    );
  }
  if (parsedUrl.protocol !== "https:" || parsedUrl.username || parsedUrl.password
    || parsedUrl.search || parsedUrl.hash || parsedUrl.pathname !== "/") {
    throw new SupabaseRequestError(
      "SUPABASE_URL phải là HTTPS Project URL, không kèm đường dẫn, query hoặc thông tin đăng nhập.",
      0,
      "CONFIGURATION"
    );
  }
  return { url: parsedUrl.origin, key };
}

async function request(path, { method = "GET", body, prefer, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const { url, key } = config();
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: "application/json"
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;

  let response;
  try {
    response = await fetch(`${url}/rest/v1/${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    const causeCode = typeof error?.cause?.code === "string" ? ` (${error.cause.code})` : "";
    throw new SupabaseRequestError(
      timedOut
        ? "Supabase không phản hồi trong thời gian cho phép."
        : `Không kết nối được Supabase${causeCode}.`,
      timedOut ? 504 : 0,
      timedOut ? "TIMEOUT" : "NETWORK"
    );
  }

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message = typeof data?.message === "string"
      ? data.message
      : typeof data?.error === "string"
        ? data.error
        : `Supabase trả về HTTP ${response.status}.`;
    throw new SupabaseRequestError(message, response.status, data?.code || "");
  }
  return data;
}

function rpc(name, args, options) {
  return request(`rpc/${encodeURIComponent(name)}`, {
    ...options,
    method: "POST",
    body: args
  });
}

function commitAccountState({
  firebaseUid,
  requestId,
  action,
  expectedProfileRevision,
  profile,
  expectedFarmRevision,
  farm,
  result
}) {
  return rpc("studymap_commit_account_state", {
    p_firebase_uid: firebaseUid,
    p_request_id: requestId,
    p_action: action,
    p_expected_profile_revision: expectedProfileRevision,
    p_profile: profile,
    p_expected_farm_revision: expectedFarmRevision,
    p_farm: farm,
    p_result: result
  }, { timeoutMs: 8000 });
}

function mirrorAccountSnapshots({
  firebaseUid,
  profileRevision = null,
  profile = null,
  farmRevision = null,
  farm = null
}) {
  return rpc("studymap_mirror_account_snapshot", {
    p_firebase_uid: firebaseUid,
    p_profile_revision: profileRevision,
    p_profile: profile,
    p_farm_revision: farmRevision,
    p_farm: farm
  }, { timeoutMs: 2000 });
}

async function readAccountSnapshot(firebaseUid, kind) {
  const table = kind === "profile" ? "study_profiles" : "study_farms";
  const field = kind === "profile" ? "profile" : "farm";
  const rows = await request(
    `${table}?firebase_uid=eq.${encodeURIComponent(firebaseUid)}&select=${field},source_revision&limit=1`
  );
  const row = Array.isArray(rows) ? rows[0] : null;
  return row && row[field] && typeof row[field] === "object" && !Array.isArray(row[field])
    ? { state: row[field], sourceRevision: String(row.source_revision || "0") }
    : null;
}

function canFallbackWrite(error) {
  return error instanceof SupabaseRequestError
    && (error.code === "CONFIGURATION" || error.status === 402 || error.status === 429);
}

module.exports = {
  request,
  rpc,
  commitAccountState,
  mirrorAccountSnapshots,
  readAccountSnapshot,
  canFallbackWrite,
  SupabaseRequestError
};
