const COLLECTIONS = Object.freeze({
  profiles: "study_profiles",
  resources: "study_resources",
  farms: "study_farms",
  leaderboard: "study_leaderboard_entries",
  feedback: "study_feedback",
  pollVotes: "study_poll_votes",
  pollStats: "study_poll_stats"
});

const DEFAULT_POCKETBASE_URL = "https://222.255.180.168.sslip.io";
const HEALTH_TIMEOUT_MS = 2_000;

function getPocketBaseUrl() {
  const buildTimeUrl = import.meta.env?.VITE_POCKETBASE_URL;
  const runtimeUrl = window.studyMapPocketBaseConfig?.url;
  const configuredUrl = typeof buildTimeUrl === "string" && buildTimeUrl.trim()
    ? buildTimeUrl
    : typeof runtimeUrl === "string" && runtimeUrl.trim()
      ? runtimeUrl
      : DEFAULT_POCKETBASE_URL;
  return configuredUrl.replace(/\/+$/, "");
}

export async function checkHealth() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const response = await fetch(`${getPocketBaseUrl()}/api/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) {
      throw new Error(`PocketBase health check failed (HTTP ${response.status}).`);
    }
    return true;
  } finally {
    window.clearTimeout(timeout);
  }
}

const SCHEMA = Object.freeze({
  study_profiles: {
    type: "base",
    fields: {
      firebase_uid: "text (required, unique)",
      profile: "json (required)",
      revision: "text",
      source_revision: "text",
      updated_at: "date"
    },
    rules: "Lock list, view, create, update and delete rules; server admin only."
  },
  study_resources: {
    type: "base",
    fields: {
      firebase_uid: "text (required, unique)",
      hearts: "number (0-5)",
      gems: "number (server-authoritative)",
      source_revision: "text",
      updated_at: "date"
    },
    rules: "Lock list, view, create, update and delete rules; server admin only."
  },
  study_farms: {
    type: "base",
    fields: {
      firebase_uid: "text (required, unique)",
      farm: "json (required)",
      revision: "text",
      source_revision: "text",
      updated_at: "date"
    },
    rules: "Lock list, view, create, update and delete rules; server admin only."
  },
  study_leaderboard_entries: {
    type: "base",
    fields: {
      week_start: "text (required)",
      scope: "text (required)",
      firebase_uid: "text (required)",
      display_name: "text",
      grade: "text",
      avatar: "text",
      pet: "text",
      frame: "text",
      points: "number",
      updated_at: "date"
    },
    uniqueIndex: ["week_start", "scope", "firebase_uid"],
    rules: "Lock list, view, create, update and delete rules; server admin only."
  },
  study_feedback: {
    type: "base",
    fields: {
      feedback_id: "text (required, unique)",
      firebase_uid: "text (required)",
      text: "text (required, max 500)",
      display_name: "text",
      created_at: "date"
    },
    rules: "Lock list, view, create, update and delete rules; server admin only."
  },
  study_poll_votes: {
    type: "base",
    fields: {
      vote_id: "text (required, unique)",
      firebase_uid: "text (required)",
      lesson_id: "text (required)",
      choices: "json (required)",
      satisfaction: "number (required, 1-5)",
      created_at: "date"
    },
    rules: "Lock list, view, create, update and delete rules; server admin only."
  },
  study_poll_stats: {
    type: "base",
    fields: {
      lesson_id: "text (required, unique)",
      votes: "number",
      satisfaction_total: "number",
      satisfaction_counts: "json",
      options: "json",
      updated_at: "date"
    },
    rules: "Lock list, view, create, update and delete rules; server admin only."
  }
});

function currentUser(firebaseUser) {
  const activeUser = window.firebase?.auth?.()?.currentUser;
  if (!activeUser) throw new Error("Hãy đăng nhập bằng Firebase trước khi đồng bộ PocketBase.");
  if (firebaseUser?.uid && activeUser.uid !== firebaseUser.uid) {
    throw new Error("Firebase user không khớp với phiên đang đăng nhập.");
  }
  return activeUser;
}

async function request(action, data = {}, authenticated = true) {
  const headers = { "Content-Type": "application/json" };
  if (authenticated) {
    const user = currentUser();
    headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }
  const response = await fetch("/api/study", {
    method: "POST",
    headers,
    body: JSON.stringify({ action, ...data })
  });
  const text = await response.text();
  let result;
  try {
    result = JSON.parse(text);
  } catch (cause) {
    throw new Error(`PocketBase bridge trả về phản hồi không hợp lệ (HTTP ${response.status}).`, { cause });
  }
  if (!response.ok) {
    const error = new Error(result.error || `Không thể hoàn tất yêu cầu PocketBase (HTTP ${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return result;
}

function requireLessonId(lessonId) {
  if (typeof lessonId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(lessonId)) {
    throw new TypeError("lessonId không hợp lệ.");
  }
  return lessonId;
}

function createSubscription(readSnapshot, callback, { onError, intervalMs = 15_000 } = {}) {
  if (typeof callback !== "function") throw new TypeError("Cần truyền callback realtime.");
  let active = true;
  let inFlight = false;
  let lastSnapshot = "";
  let timer;

  const refresh = async () => {
    if (!active || inFlight || document.visibilityState === "hidden") return;
    inFlight = true;
    try {
      const snapshot = await readSnapshot();
      const serialized = JSON.stringify(snapshot);
      if (active && serialized !== lastSnapshot) {
        lastSnapshot = serialized;
        callback(snapshot);
      }
    } catch (error) {
      if (active) {
        if (typeof onError === "function") onError(error);
        else console.error("PocketBase realtime polling failed:", error);
      }
    } finally {
      inFlight = false;
    }
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") void refresh();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  timer = window.setInterval(() => { void refresh(); }, intervalMs);
  void refresh();

  return () => {
    active = false;
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}

export async function getStatus() {
  await checkHealth();
  return request("pocketbase-status", {}, false);
}

export async function getProfile(firebaseUser) {
  currentUser(firebaseUser);
  const result = await request("pocketbase-profile-get");
  return result.profile || null;
}

export async function saveProfile(firebaseUser, profile) {
  currentUser(firebaseUser);
  if (!profile || typeof profile !== "object") throw new TypeError("profile không hợp lệ.");
  const result = await request("profile-update", {
    displayName: profile.displayName,
    grade: profile.grade,
    avatar: profile.avatar,
    pet: profile.pet
  });
  return result.profile;
}

export function subscribeProfile(firebaseUser, callback, options) {
  currentUser(firebaseUser);
  return createSubscription(async () => {
    const result = await request("pocketbase-profile-get");
    return result.profile || null;
  }, callback, options);
}

export async function getResources(firebaseUser) {
  currentUser(firebaseUser);
  const result = await request("pocketbase-resources-get");
  return result.resources || null;
}

export async function saveResources(firebaseUser, resources) {
  currentUser(firebaseUser);
  if (!resources || typeof resources !== "object" || Array.isArray(resources)) {
    throw new TypeError("resources không hợp lệ.");
  }
  return request("pocketbase-resources-save", { hearts: resources.hearts });
}

export function subscribeResources(firebaseUser, callback, options) {
  currentUser(firebaseUser);
  return createSubscription(async () => {
    const result = await request("pocketbase-resources-get");
    return result.resources || null;
  }, callback, options);
}

export async function getFarm(firebaseUser) {
  currentUser(firebaseUser);
  const result = await request("pocketbase-farm-get");
  return result.farm || null;
}

export function subscribeFarm(firebaseUser, callback, options) {
  currentUser(firebaseUser);
  return createSubscription(async () => {
    const result = await request("pocketbase-farm-get");
    return result.farm || null;
  }, callback, options);
}

export async function listLeaderboard({ weekStart, scope }) {
  if (!weekStart || !scope) throw new TypeError("weekStart và scope là bắt buộc.");
  const result = await request("pocketbase-leaderboard-list", { weekStart, scope }, false);
  const weekEndsAt = new Date(`${weekStart}T00:00:00.000Z`);
  weekEndsAt.setUTCDate(weekEndsAt.getUTCDate() + 7);
  return {
    entries: result.entries || [],
    week: weekStart,
    weekEndsAt: weekEndsAt.toISOString()
  };
}

export function subscribeLeaderboard(query, callback, options) {
  if (!query?.weekStart || !query?.scope) throw new TypeError("weekStart và scope là bắt buộc.");
  return createSubscription(() => listLeaderboard(query), callback, options);
}

export async function createFeedback(firebaseUser, feedback) {
  currentUser(firebaseUser);
  if (typeof feedback?.text !== "string") throw new TypeError("feedback.text không hợp lệ.");
  return request("feedback-submit", { text: feedback.text, feedbackId: feedback.feedbackId });
}

export async function listFeedback() {
  const result = await request("pocketbase-feedback-list", {}, false);
  return result.feedback || [];
}

export function subscribeFeedback(callback, options) {
  return createSubscription(listFeedback, callback, options);
}

export async function createPollVote(firebaseUser, vote) {
  currentUser(firebaseUser);
  if (!vote || typeof vote !== "object") throw new TypeError("vote không hợp lệ.");
  return request("poll-vote", {
    lessonId: requireLessonId(vote.lessonId),
    choices: vote.choices,
    satisfaction: vote.satisfaction,
    voteId: vote.voteId
  });
}

export async function getPollStats(lessonId) {
  const result = await request("pocketbase-poll-stats", {
    lessonId: requireLessonId(lessonId)
  }, false);
  return result.stats || null;
}

export function subscribePollStats(lessonId, callback, options) {
  const id = requireLessonId(lessonId);
  return createSubscription(() => getPollStats(id), callback, options);
}

export async function listPollVotes(firebaseUser, lessonId) {
  currentUser(firebaseUser);
  const result = await request("pocketbase-poll-votes-list", {
    lessonId: requireLessonId(lessonId)
  });
  return result.votes || [];
}

export async function unsubscribe(subscription) {
  if (typeof subscription !== "function") throw new TypeError("subscription không phải hàm unsubscribe.");
  subscription();
}

export const pocketbaseClient = Object.freeze({
  checkHealth,
  collections: COLLECTIONS,
  schema: SCHEMA,
  getStatus,
  getProfile,
  saveProfile,
  subscribeProfile,
  getResources,
  saveResources,
  subscribeResources,
  getFarm,
  subscribeFarm,
  listLeaderboard,
  subscribeLeaderboard,
  createFeedback,
  listFeedback,
  subscribeFeedback,
  createPollVote,
  getPollStats,
  subscribePollStats,
  listPollVotes,
  unsubscribe
});

if (typeof window !== "undefined") {
  window.studyMapPocketBase = pocketbaseClient;
  window.dispatchEvent(new window.CustomEvent("studyMapPocketBaseReady", { detail: pocketbaseClient }));
}
