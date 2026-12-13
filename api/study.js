const crypto = require("node:crypto");
const FARM_CATALOG = require("../farm-catalog");
const { consumeAiRateLimit, consumeRateLimit, clientIp } = require("./rate-limit");
const { verifyAnswerProof } = require("./question-validation");
const { getWeeklyRankedEntries } = require("./leaderboard-ranking");
const { mergePublicFeedback } = require("./public-feedback");
const { serializeFirestoreValue, firestoreRevision } = require("./account-snapshot");
const pocketbaseStore = require("./pocketbase-store");
const {
  answerMilestoneBonus,
  answerClaimId,
  lessonStreakBonus
} = require("./reward-validation");
const {
  moderateUserText,
  ModerationUnavailableError,
  hasBlockedModerationText,
  hasDisallowedDisplayNameTerm
} = require("./content-moderation");
const {
  request: supabaseRequest,
  rpc: supabaseRpc,
  mirrorAccountSnapshots,
  readAccountSnapshot,
  canFallbackWrite,
  SupabaseRequestError
} = require("./supabase");
const {
  CHAT_DISABLED_MESSAGE,
  DISABLED_SOCIAL_ACTIONS
} = require("./social");

let firebaseAdmin;
let firebaseAdminPromise;
let FieldValue;
let FieldPath;
let getAuth;
let getFirestore;

const FIREBASE_PROJECT_ID = "studymap-caogiatue-160413";
const POLL_SHARD_COUNT = 8;
const LEGACY_POLL_SHARD_COUNT = 32;
const POLL_SHARD_COMPACTION_VERSION = 1;
const DISPLAY_NAME_MODERATION_VERSION = 2;
const SAFE_DEFAULT_DISPLAY_NAME = "Học sinh StudyMap";
const GRADES = new Set(["6", "7", "8", "9"]);
const AVATARS = new Set(["default", "sunrise", "comet", "lotus", "phoenix"]);
const PETS = new Set(["", "cat", "dog", "rabbit", "dragon", "robot", "owl", "fox", "moon-cat", "season-pet", "top-dragon"]);
const BASIC_PETS = new Set(["cat", "dog", "rabbit", "dragon", "robot"]);
const COLLECTIBLE_PETS = new Set(["owl", "fox", "moon-cat", "season-pet", "top-dragon"]);
const PET_COLLECTION_LIMIT = 10;
const FARM_ANIMAL_LIMIT = 10;
const ANIMAL_CARE_COOLDOWN_MS = 12 * 60 * 60 * 1000;
const POLL_OPTIONS = new Set(["design", "motion", "lessons", "practice", "farm", "companion", "achievements"]);
const SHOP_ITEMS = {
  "avatar-sunrise": { cost: 35, kind: "avatar", value: "sunrise" },
  "avatar-comet": { cost: 55, kind: "avatar", value: "comet" },
  "avatar-lotus": { cost: 75, kind: "avatar", value: "lotus" },
  "avatar-phoenix": { cost: 140, kind: "avatar", value: "phoenix" },
  "pet-owl": { cost: 600, kind: "pet", value: "owl" },
  "pet-fox": { cost: 950, kind: "pet", value: "fox" },
  "pet-moon-cat": { cost: 1500, kind: "pet", value: "moon-cat" }
};
const GAME_PURCHASES = { heart: 8, shield: 25, food: 10 };
const LIMITED_REWARDS = {
  "top-dragon": { maximum: 30, season: "2026-27", kind: "pet", value: "top-dragon" }
};
const WEEKLY_REWARD_ROTATION = [
  { topSeed: "dragon-fruit", otherSeed: "carrot", egg: "transcendent-egg" },
  { topSeed: "mushroom", otherSeed: "strawberry", egg: "legendary-egg" },
  { topSeed: "sugar-apple", otherSeed: "blueberry", egg: "mythical-egg" },
  { topSeed: "mango", otherSeed: "tomato", egg: "divine-egg" }
];
const WEEKLY_MYSTERY_PETS = ["top-dragon", "owl", "fox", "moon-cat", "season-pet"];
const DAILY_REWARD_LIMITS = { answer: { gems: 1, points: 2 }, lesson: { gems: 5, points: 10, max: 3 } };
const DEFAULT_FARM = {
  plots: Array(6).fill(null),
  animals: [],
  seeds: { carrot: 3 },
  eggs: {},
  incubatingEgg: null,
  pets: [],
  equippedPets: [],
  produce: {},
  shopPurchases: { bucket: -1, seeds: {}, eggs: {} },
  weather: "sunny",
  weatherAt: 0,
  version: 3,
  starterAnimalGranted: false
};
const SEEDS_BY_ID = new Map(FARM_CATALOG.seeds.map((seed) => [seed.id, seed]));
const PETS_BY_ID = new Map(FARM_CATALOG.pets.map((pet) => [pet.id, pet]));
const EGGS_BY_ID = new Map(FARM_CATALOG.eggs.map((egg) => [egg.id, egg]));
const PET_EFFECT_BONUS = { common: 0.01, uncommon: 0.015, rare: 0.02, legendary: 0.03, mythical: 0.04, divine: 0.05 };
const FARM_PRODUCE_PRICES = { egg: 2, milk: 4, wool: 3, honey: 5 };
const ANIMAL_TYPES = {
  chicken: { cost: 12, product: "egg", interval: 30 * 60 * 1000, emoji: "🐔" },
  cow: { cost: 35, product: "milk", interval: 2 * 60 * 60 * 1000, emoji: "🐄" },
  sheep: { cost: 28, product: "wool", interval: 90 * 60 * 1000, emoji: "🐑" },
  bee: { cost: 24, product: "honey", interval: 75 * 60 * 1000, emoji: "🐝" },
  rabbit: { cost: 20, product: "carrot", interval: 45 * 60 * 1000, emoji: "🐇" }
};

function json(res, status, body) {
  return res.status(status).json(body);
}

function sameOrigin(req) {
  const headers = req.headers || {};
  const origin = headers.origin;
  const host = headers.host;
  if (typeof origin !== "string" || typeof host !== "string") return false;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === host.toLowerCase()
      && (parsed.protocol === "https:" || ["localhost", "127.0.0.1"].includes(parsed.hostname));
  } catch {
    return false;
  }
}

async function loadFirebaseAdmin() {
  if (!firebaseAdminPromise) {
    firebaseAdminPromise = Promise.all([
      import("firebase-admin/app"),
      import("firebase-admin/auth"),
      import("firebase-admin/firestore")
    ]).then(([appModule, authModule, firestoreModule]) => {
      firebaseAdmin = {
        cert: appModule.cert,
        getApps: appModule.getApps,
        initializeApp: appModule.initializeApp
      };
      getAuth = authModule.getAuth;
      getFirestore = firestoreModule.getFirestore;
      FieldValue = firestoreModule.FieldValue;
      FieldPath = firestoreModule.FieldPath;
      return firebaseAdmin;
    }).catch((error) => {
      firebaseAdminPromise = undefined;
      const causeMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Không tải được Firebase Admin SDK trên máy chủ: ${causeMessage}`, { cause: error });
    });
  }
  return firebaseAdminPromise;
}

async function firebase() {
  const { cert, getApps, initializeApp } = await loadFirebaseAdmin();
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (encoded && raw) {
    throw new Error("Chỉ cấu hình một trong FIREBASE_SERVICE_ACCOUNT hoặc FIREBASE_SERVICE_ACCOUNT_BASE64.");
  }
  if (!encoded && !raw) {
    throw new Error("Thiếu FIREBASE_SERVICE_ACCOUNT hoặc FIREBASE_SERVICE_ACCOUNT_BASE64 trên Vercel.");
  }

  let credentials;
  try {
    credentials = encoded
      ? JSON.parse(Buffer.from(encoded, "base64").toString("utf8"))
      : JSON.parse(raw);
  } catch (error) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT hoặc FIREBASE_SERVICE_ACCOUNT_BASE64 không phải JSON hợp lệ.", { cause: error });
  }

  if (!credentials || typeof credentials !== "object" || Array.isArray(credentials)
    || typeof credentials.project_id !== "string"
    || typeof credentials.private_key !== "string"
    || typeof credentials.client_email !== "string") {
    throw new Error("Service account phải có project_id, private_key và client_email dạng chuỗi.");
  }

  const configuredProjectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (configuredProjectId && configuredProjectId !== FIREBASE_PROJECT_ID) {
    throw new Error(`FIREBASE_PROJECT_ID phải là ${FIREBASE_PROJECT_ID}.`);
  }
  if (credentials.project_id !== FIREBASE_PROJECT_ID) {
    throw new Error(`Service account phải thuộc Firebase project ${FIREBASE_PROJECT_ID}.`);
  }

  const privateKey = credentials.private_key.replace(/\\n/g, "\n").trim();
  if (!privateKey.startsWith("-----BEGIN PRIVATE KEY-----")
    && !privateKey.startsWith("-----BEGIN RSA PRIVATE KEY-----")) {
    throw new Error("private_key không đúng định dạng PEM. Kiểm tra giá trị FIREBASE_SERVICE_ACCOUNT trên Vercel.");
  }
  credentials = { ...credentials, private_key: privateKey };

  const existingApp = getApps().find((app) => app.name === "[DEFAULT]");
  if (existingApp) {
    if (existingApp.options.projectId !== FIREBASE_PROJECT_ID) {
      throw new Error(`Firebase Admin đã khởi tạo sai project; cần ${FIREBASE_PROJECT_ID}.`);
    }
    return existingApp;
  }

  let credential;
  try {
    credential = cert(credentials);
  } catch (error) {
    throw new Error("Không tạo được Firebase Admin credential. Kiểm tra private_key PEM trong service account.", { cause: error });
  }
  return initializeApp({ credential, projectId: FIREBASE_PROJECT_ID });
}

async function authenticatedUser(req, app) {
  const authorization = req.headers.authorization || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return null;
  try {
    return await getAuth(app).verifyIdToken(token);
  } catch {
    return null;
  }
}

async function verifyProfileDisplayName(profile) {
  const displayName = cleanText(profile.displayName, 40);
  if (!displayName || !isAppropriateDisplayName(displayName)) {
    return {
      ...profile,
      displayName: SAFE_DEFAULT_DISPLAY_NAME,
      displayNameModerationVersion: DISPLAY_NAME_MODERATION_VERSION
    };
  }

  try {
    const result = await moderateUserText(displayName, "displayName");
    return {
      ...profile,
      displayName: result.allowed ? displayName : SAFE_DEFAULT_DISPLAY_NAME,
      displayNameModerationVersion: DISPLAY_NAME_MODERATION_VERSION
    };
  } catch (error) {
    if (!(error instanceof ModerationUnavailableError)) throw error;
    console.error("Could not verify a profile display name; using a safe public name.", error.message);
    return {
      ...profile,
      displayName: SAFE_DEFAULT_DISPLAY_NAME,
      displayNameModerationVersion: DISPLAY_NAME_MODERATION_VERSION
    };
  }
}

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isAppropriateDisplayName(value) {
  return isCivilFeedback(value) && !hasDisallowedDisplayNameTerm(value);
}

function isCivilFeedback(value) {
  return !hasBlockedModerationText(value);
}

function dateKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function previousDateKey(day) {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

function weekKey(date = new Date()) {
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = monday.getUTCDay() || 7;
  monday.setUTCDate(monday.getUTCDate() - day + 1);
  return monday.toISOString().slice(0, 10);
}

function priorWeekKey(key) {
  const monday = new Date(`${key}T00:00:00.000Z`);
  monday.setUTCDate(monday.getUTCDate() - 7);
  return monday.toISOString().slice(0, 10);
}

function weeklyRewardFor(key) {
  const weekNumber = Math.floor(Date.parse(`${key}T00:00:00.000Z`) / (7 * 24 * 60 * 60 * 1000));
  const index = ((weekNumber % WEEKLY_REWARD_ROTATION.length) + WEEKLY_REWARD_ROTATION.length) % WEEKLY_REWARD_ROTATION.length;
  return WEEKLY_REWARD_ROTATION[index];
}

function selectWeeklyMysteryPet(key, owned, ownedItemIds, petCapacityAvailable, topPetAvailable) {
  if (!petCapacityAvailable) return "";
  const weekNumber = Math.floor(Date.parse(`${key}T00:00:00.000Z`) / (7 * 24 * 60 * 60 * 1000));
  const start = ((weekNumber % WEEKLY_MYSTERY_PETS.length) + WEEKLY_MYSTERY_PETS.length) % WEEKLY_MYSTERY_PETS.length;
  for (let offset = 0; offset < WEEKLY_MYSTERY_PETS.length; offset += 1) {
    const petId = WEEKLY_MYSTERY_PETS[(start + offset) % WEEKLY_MYSTERY_PETS.length];
    if (owned.has(petId) || ownedItemIds.has(petId)) continue;
    if (petId === "top-dragon" && !topPetAvailable) continue;
    return petId;
  }
  return "";
}

function validWeekKey(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const monday = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(monday.getTime()) && monday.toISOString().slice(0, 10) === value
    && weekKey(monday) === value && value < weekKey();
}

function validDocumentId(value, maxLength = 100) {
  return typeof value === "string" && value.length > 0 && value.length <= maxLength
    && /^[A-Za-z0-9_-]+$/.test(value);
}

function publicLeaderboardRow(snapshot, profileSnapshot) {
  const value = snapshot.data();
  const currentProfile = profileSnapshot?.exists ? profileSnapshot.data() : value;
  const displayName = currentProfile.displayName || value.displayName || "Học sinh StudyMap";
  return {
    uid: snapshot.id,
    displayName: currentProfile.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
      && isAppropriateDisplayName(displayName) ? displayName : SAFE_DEFAULT_DISPLAY_NAME,
    grade: currentProfile.grade || value.grade || "",
    avatar: currentProfile.avatar || value.avatar || "default",
    pet: currentProfile.pet || value.pet || "",
    frame: currentProfile.frame === "rainbow" ? "rainbow" : "",
    points: Math.max(0, Number(value.points) || 0)
  };
}

async function updateLeaderboard(db, uid, profile) {
  const row = {
    displayName: profile.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
      && isAppropriateDisplayName(profile.displayName) ? profile.displayName : SAFE_DEFAULT_DISPLAY_NAME,
    grade: profile.grade,
    avatar: profile.avatar,
    pet: profile.pet,
    frame: profile.frame === "rainbow" ? "rainbow" : "",
    points: profile.points,
    updatedAt: FieldValue.serverTimestamp()
  };
  await Promise.all([
    db.collection("studyLeaderboards").doc(profile.grade).collection("entries").doc(uid).set(row, { merge: true }),
    db.collection("studyLeaderboards").doc("all").collection("entries").doc(uid).set(row, { merge: true })
  ]);
}

async function mirrorWeeklyLeaderboard(uid, profile, week, scope, points) {
  const row = {
    p_week_start: week,
    p_firebase_uid: uid,
    p_display_name: profile.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
      && isAppropriateDisplayName(profile.displayName) ? profile.displayName : SAFE_DEFAULT_DISPLAY_NAME,
    p_grade: profile.grade || "",
    p_avatar: profile.avatar || "default",
    p_pet: profile.pet || "",
    p_frame: profile.frame === "rainbow" ? "rainbow" : "",
    p_points: points,
    p_updated_at: new Date().toISOString()
  };
  try {
    await supabaseRpc("studymap_upsert_leaderboard_entry", {
      ...row,
      p_scope: scope
    }, { timeoutMs: 3000 });
  } catch (error) {
    if (!(error instanceof SupabaseRequestError)) throw error;
    console.warn("Could not mirror the weekly leaderboard entry to Supabase:", error.message);
  }
  try {
    if (pocketbaseStore.isConfigured()) {
      await pocketbaseStore.mirrorLeaderboardEntries([{
        uid,
        displayName: row.p_display_name,
        grade: row.p_grade,
        avatar: row.p_avatar,
        pet: row.p_pet,
        frame: row.p_frame,
        points: row.p_points,
        updatedAt: row.p_updated_at
      }], week, scope);
    }
  } catch (error) {
    console.warn("Could not mirror the weekly leaderboard entry to PocketBase:", error.message);
  }
}

async function mirrorFirebaseAccountSnapshot(db, uid, { includeProfile = true, includeFarm = true } = {}) {
  const supabaseConfigured = Boolean(process.env.SUPABASE_URL
    && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
  const pocketbaseConfigured = pocketbaseStore.isConfigured();
  if (!supabaseConfigured && !pocketbaseConfigured) return;
  try {
    const profileRef = db.collection("studyProfiles").doc(uid);
    const farmRef = db.collection("studyFarms").doc(uid);
    const [profile, farm] = await Promise.all([
      includeProfile ? profileRef.get() : null,
      includeFarm ? farmRef.get() : null
    ]);
    if (!profile?.exists && !farm?.exists) return;
    const snapshot = {
      firebaseUid: uid,
      profileRevision: profile?.exists ? firestoreRevision(profile) : null,
      profile: profile?.exists ? serializeFirestoreValue(profile.data()) : null,
      farmRevision: farm?.exists ? firestoreRevision(farm) : null,
      farm: farm?.exists ? serializeFirestoreValue(farm.data()) : null
    };
    if (supabaseConfigured) {
      try {
        await mirrorAccountSnapshots(snapshot);
      } catch (error) {
        console.warn("Could not mirror the current Firebase account snapshot to Supabase:", error.message);
      }
    }
    if (pocketbaseConfigured) {
      try {
        await pocketbaseStore.mirrorAccount({
          uid,
          profile: snapshot.profile,
          farm: snapshot.farm,
          profileRevision: snapshot.profileRevision,
          farmRevision: snapshot.farmRevision
        });
      } catch (error) {
        console.warn("Could not mirror the current Firebase account snapshot to PocketBase:", error.message);
      }
    }
  } catch (error) {
    console.warn("Could not load the current Firebase account snapshot for mirroring:", error.message);
  }
}

function isFirestoreQuotaError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return error?.code === 8 || error?.code === "8" || message.includes("RESOURCE_EXHAUSTED");
}

function pollStatsFromSupabase(row) {
  const votes = Math.max(0, Number(row.votes) || 0);
  const satisfactionTotal = Math.max(0, Number(row.satisfaction_total) || 0);
  return {
    votes,
    satisfactionTotal,
    satisfaction: votes ? Math.round(satisfactionTotal / votes) : 0,
    satisfactionCounts: Object.fromEntries([1, 2, 3, 4, 5].map((rating) => [
      rating,
      Math.max(0, Number(row.satisfaction_counts?.[rating]) || 0)
    ])),
    options: Object.fromEntries([...POLL_OPTIONS].map((key) => [
      key,
      Math.max(0, Number(row.options?.[key]) || 0)
    ]))
  };
}

function deterministicUuid(value) {
  const hex = crypto.createHash("sha256").update(String(value)).digest("hex").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function seedSupabasePollStats(lessonId, stats) {
  try {
    await supabaseRequest("study_poll_stats", {
      method: "POST",
      prefer: "resolution=ignore-duplicates,return=minimal",
      body: {
        lesson_id: lessonId,
        votes: stats.votes,
        satisfaction_total: stats.satisfactionTotal,
        satisfaction_counts: stats.satisfactionCounts,
        options: stats.options
      }
    });
  } catch (error) {
    if (!(error instanceof SupabaseRequestError)) throw error;
    console.warn("Could not import legacy poll totals into Supabase:", error.message);
  }
  try {
    if (pocketbaseStore.isConfigured()) await pocketbaseStore.mirrorPollStats(lessonId, stats);
  } catch (error) {
    console.warn("Could not mirror poll totals to PocketBase:", error.message);
  }
}

async function seedSupabaseFeedback(items) {
  if (!items.length) return;
  try {
    await supabaseRequest("study_feedback", {
      method: "POST",
      prefer: "resolution=ignore-duplicates,return=minimal",
      body: items.map((item) => ({
        id: item.id,
        firebase_uid: item.uid,
        text: item.text,
        display_name: item.displayName,
        created_at: item.createdAt || new Date().toISOString()
      }))
    });
  } catch (error) {
    if (!(error instanceof SupabaseRequestError)) throw error;
    console.warn("Could not import legacy feedback into Supabase:", error.message);
  }
  try {
    if (pocketbaseStore.isConfigured()) {
      await Promise.all(items.map((item) => pocketbaseStore.mirrorFeedback({
        feedbackId: item.id,
        uid: item.uid,
        text: item.text,
        displayName: item.displayName,
        createdAt: item.createdAt
      })));
    }
  } catch (error) {
    console.warn("Could not mirror legacy feedback to PocketBase:", error.message);
  }
}

async function seedSupabaseLeaderboard(entries, week, scope) {
  if (!entries.length) return;
  try {
    await supabaseRequest("study_leaderboard_entries", {
      method: "POST",
      prefer: "resolution=merge-duplicates,return=minimal",
      body: entries.map((entry) => ({
        week_start: week,
        scope,
        firebase_uid: entry.uid,
        display_name: entry.displayName,
        grade: entry.grade,
        avatar: entry.avatar,
        pet: entry.pet,
        frame: entry.frame,
        points: entry.points,
        updated_at: entry.updatedAt || new Date().toISOString()
      }))
    });
  } catch (error) {
    if (!(error instanceof SupabaseRequestError)) throw error;
    console.warn("Could not import legacy leaderboard entries into Supabase:", error.message);
  }
  try {
    if (pocketbaseStore.isConfigured()) {
      await pocketbaseStore.mirrorLeaderboardEntries(entries, week, scope);
    }
  } catch (error) {
    console.warn("Could not mirror leaderboard entries to PocketBase:", error.message);
  }
}

async function readSupabaseAction(action, body) {
  if (action === "poll-stats") {
    const lessonId = validDocumentId(body.lessonId) ? body.lessonId : "general";
    const rows = await supabaseRequest(
      `study_poll_stats?lesson_id=eq.${encodeURIComponent(lessonId)}&select=lesson_id,votes,satisfaction_total,satisfaction_counts,options&limit=1`
    );
    return rows?.[0] ? pollStatsFromSupabase(rows[0]) : null;
  }
  if (action === "feedback-list") {
    const rows = await supabaseRequest(
      "study_feedback?select=id,firebase_uid,text,display_name,created_at&order=created_at.desc&limit=100"
    );
    return {
      feedback: (Array.isArray(rows) ? rows : []).map((item) => ({
        id: item.id,
        uid: item.firebase_uid || "legacy-supabase",
        text: item.text,
        displayName: item.display_name || "Học sinh StudyMap",
        createdAt: item.created_at || ""
      })).filter((item) => typeof item.text === "string"
        && isCivilFeedback(item.text)
        && isCivilFeedback(item.displayName)).slice(0, 100)
    };
  }
  if (action === "leaderboard") {
    const scope = body.scope;
    if (scope !== "all" && !GRADES.has(String(scope))) return null;
    const currentWeek = weekKey();
    const rows = await supabaseRequest(
      `study_leaderboard_entries?week_start=eq.${currentWeek}&scope=eq.${encodeURIComponent(scope)}&select=firebase_uid,display_name,grade,avatar,pet,frame,points,updated_at&order=points.desc,updated_at.asc&limit=30`
    );
    const weekEnd = new Date(`${currentWeek}T00:00:00.000Z`);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
    return {
      entries: (Array.isArray(rows) ? rows : []).map((row) => ({
        uid: row.firebase_uid,
        displayName: isAppropriateDisplayName(row.display_name)
          ? row.display_name
          : SAFE_DEFAULT_DISPLAY_NAME,
        grade: row.grade || "",
        avatar: row.avatar || "default",
        pet: row.pet || "",
        frame: row.frame === "rainbow" ? "rainbow" : "",
        points: Math.max(0, Number(row.points) || 0),
        updatedAt: row.updated_at || ""
      })),
      week: currentWeek,
      weekEndsAt: weekEnd.toISOString()
    };
  }
  return null;
}

function emptySatisfactionCounts() {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

async function recoverSatisfactionCounts(db, lessonId) {
  const votesByUser = new Map();
  const voterSnapshot = await db.collection("studyPollVoters").where("lessonId", "==", lessonId).get();
  for (const voter of voterSnapshot.docs) {
    if (!voter.id.endsWith(`_${lessonId}`)) continue;
    const data = voter.data();
    if (data.shardId) continue;
    const rating = Number(data.satisfaction);
    if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
      const uid = typeof data.uid === "string" ? data.uid : voter.id.slice(0, -(lessonId.length + 1));
      votesByUser.set(uid, rating);
    }
  }

  const legacyVotes = await db.collection("studyPollVotes").where("lessonId", "==", lessonId).get();
  for (const vote of legacyVotes.docs) {
    const data = vote.data();
    const rating = Number(data.satisfaction);
    const uid = typeof data.uid === "string" ? data.uid : vote.id.slice(0, -(lessonId.length + 1));
    if (!votesByUser.has(uid) && Number.isInteger(rating) && rating >= 1 && rating <= 5) {
      votesByUser.set(uid, rating);
    }
  }

  const counts = emptySatisfactionCounts();
  for (const rating of votesByUser.values()) counts[rating] += 1;
  return counts;
}

async function compactLegacyPollShards(db, pollRef, lessonId, pollData) {
  const legacyShardIds = Array.from(
    { length: LEGACY_POLL_SHARD_COUNT - POLL_SHARD_COUNT },
    (_, index) => String(index + POLL_SHARD_COUNT)
  );
  const legacyCheck = await pollRef.collection("shards")
    .where(FieldPath.documentId(), "in", legacyShardIds)
    .limit(1)
    .get();
  if (legacyCheck.empty) {
    await pollRef.set({ shardsCompactedVersion: POLL_SHARD_COMPACTION_VERSION }, { merge: true });
    return;
  }

  const recoveredSatisfactionCounts = !pollData.satisfactionCounts
    ? await recoverSatisfactionCounts(db, lessonId)
    : null;
  await db.runTransaction(async (transaction) => {
    const pollSnapshot = await transaction.get(pollRef);
    const shardRefs = legacyShardIds.map((id) => pollRef.collection("shards").doc(id));
    const shards = await Promise.all(shardRefs.map((ref) => transaction.get(ref)));
    const data = pollSnapshot.exists ? pollSnapshot.data() : {};
    if (Number(data.shardsCompactedVersion) >= POLL_SHARD_COMPACTION_VERSION) {
      return;
    }

    const legacyShards = shards;
    const counts = { ...(data.counts || {}) };
    let satisfactionCounts = data.satisfactionCounts
      ? { ...data.satisfactionCounts }
      : recoveredSatisfactionCounts ? { ...recoveredSatisfactionCounts } : null;
    let votes = Math.max(0, Number(data.votes) || 0);
    let satisfactionTotal = Math.max(0, Number(data.satisfactionTotal) || 0);
    for (const shardSnapshot of legacyShards) {
      if (!shardSnapshot.exists) continue;
      const shard = shardSnapshot.data();
      votes += Math.max(0, Number(shard.votes) || 0);
      satisfactionTotal += Math.max(0, Number(shard.satisfactionTotal) || 0);
      for (const key of POLL_OPTIONS) {
        counts[key] = (Number(counts[key]) || 0) + Math.max(0, Number(shard.counts?.[key]) || 0);
      }
      if (satisfactionCounts || shard.satisfactionCounts) {
        satisfactionCounts = satisfactionCounts || emptySatisfactionCounts();
        for (const rating of [1, 2, 3, 4, 5]) {
          satisfactionCounts[rating] = (Number(satisfactionCounts[rating]) || 0)
            + Math.max(0, Number(shard.satisfactionCounts?.[rating]) || 0);
        }
      }
    }

    transaction.set(pollRef, {
      votes,
      counts,
      satisfactionTotal,
      ...(satisfactionCounts ? { satisfactionCounts } : {}),
      shardsCompactedVersion: POLL_SHARD_COMPACTION_VERSION
    }, { merge: true });
    legacyShards.forEach((shardSnapshot) => {
      if (shardSnapshot.exists) transaction.delete(shardSnapshot.ref);
    });
  });
}

function defaultProfile(uid, displayName, grade, legacyGems) {
  const name = cleanText(displayName, 40);
  return {
    displayName: name && isAppropriateDisplayName(name) ? name : "Học sinh StudyMap",
    grade: GRADES.has(grade) ? grade : "6",
    avatar: "default",
    pet: "",
    gems: Math.max(0, Math.min(100, Math.floor(Number(legacyGems) || 0))),
    points: 0,
    owned: ["default"],
    frame: "",
    ownedFrames: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  };
}

function farmState(value) {
  if (!value || typeof value !== "object") return structuredClone(DEFAULT_FARM);
  const legacySeeds = value.seeds && typeof value.seeds === "object" ? value.seeds : {};
  const seeds = Object.fromEntries(FARM_CATALOG.seeds.map((seed) => [
    seed.id,
    Math.max(0, Math.min(99, Math.floor(Number(legacySeeds[seed.id]) || 0)))
  ]));
  seeds.carrot = Math.min(99, seeds.carrot + Math.max(0, Math.floor(Number(legacySeeds.common) || 0)));
  seeds["dragon-fruit"] = Math.min(99, seeds["dragon-fruit"] + Math.max(0, Math.floor(Number(legacySeeds.rare) || 0)));
  const pets = Array.isArray(value.pets) ? value.pets
    .filter((pet) => pet && typeof pet.instanceId === "string" && PETS_BY_ID.has(pet.kind))
    .slice(0, 100) : [];
  const petIds = new Set(pets.map((pet) => pet.instanceId));
  const eggs = Object.fromEntries(FARM_CATALOG.eggs.map((egg) => [
    egg.id,
    Math.max(0, Math.min(20, Math.floor(Number(value.eggs?.[egg.id]) || 0)))
  ]));
  const incubatingEgg = FARM_CATALOG.normalizeIncubatingEgg(value.incubatingEgg);
  const plots = Array.from({ length: 6 }, (_, index) => {
    const crop = value.plots?.[index];
    if (!crop) return null;
    const seedId = SEEDS_BY_ID.has(crop.seedId) ? crop.seedId
      : crop.kind === "rare" ? "dragon-fruit" : crop.kind === "common" ? "carrot" : "";
    return seedId ? { ...crop, seedId } : null;
  });
  const produceIds = [...FARM_CATALOG.seeds.map((seed) => seed.id), ...Object.keys(FARM_PRODUCE_PRICES)];
  const produce = Object.fromEntries(produceIds.map((id) => [
    id,
    Math.max(0, Math.min(999, Math.floor(Number(value.produce?.[id]) || 0)))
  ]));
  produce.carrot = Math.min(999, produce.carrot + Math.max(0, Math.floor(Number(value.produce?.fruit) || 0)));
  produce["dragon-fruit"] = Math.min(999, produce["dragon-fruit"] + Math.max(0, Math.floor(Number(value.produce?.["rare-fruit"]) || 0)));
  const savedPurchases = value.shopPurchases && typeof value.shopPurchases === "object"
    ? value.shopPurchases : {};
  const shopPurchases = {
    bucket: Number.isSafeInteger(Number(savedPurchases.bucket)) ? Number(savedPurchases.bucket) : -1,
    seeds: Object.fromEntries(FARM_CATALOG.seeds.map((seed) => [
      seed.id,
      Math.max(0, Math.min(99, Math.floor(Number(savedPurchases.seeds?.[seed.id]) || 0)))
    ])),
    eggs: Object.fromEntries(FARM_CATALOG.eggs.map((egg) => [
      egg.id,
      Math.max(0, Math.min(20, Math.floor(Number(savedPurchases.eggs?.[egg.id]) || 0)))
    ]))
  };
  return {
    ...structuredClone(DEFAULT_FARM),
    ...value,
    plots,
    animals: Array.isArray(value.animals) ? value.animals.slice(0, FARM_ANIMAL_LIMIT) : [],
    seeds,
    eggs,
    incubatingEgg,
    pets,
    equippedPets: Array.isArray(value.equippedPets)
      ? [...new Set(value.equippedPets.filter((id) => petIds.has(id)))].slice(0, 3) : [],
    produce,
    shopPurchases,
    version: 3
  };
}

function equippedPetEffects(state) {
  const effects = { growth: 0, value: 0, yield: 0 };
  const petsByInstance = new Map(state.pets.map((pet) => [pet.instanceId, pet]));
  state.equippedPets.forEach((instanceId) => {
    const pet = petsByInstance.get(instanceId);
    const config = pet && PETS_BY_ID.get(pet.kind);
    if (config && Object.hasOwn(effects, config.effect)) {
      effects[config.effect] = Math.min(0.3, effects[config.effect] + (PET_EFFECT_BONUS[config.rarity] || 0));
    }
  });
  return effects;
}

function currentGemBalance(value) {
  return Math.max(0, Math.min(1_000_000_000, Math.floor(Number(value) || 0)));
}

async function handlePocketBaseAction(action, body, uid, db) {
  if (action === "pocketbase-profile-get") {
    return { profile: await pocketbaseStore.getProfile(uid) };
  }
  if (action === "pocketbase-resources-get") {
    return { resources: await pocketbaseStore.getResources(uid) };
  }
  if (action === "pocketbase-resources-save") {
    const hearts = Number(body.hearts);
    if (!Number.isInteger(hearts) || hearts < 0 || hearts > 5) {
      throw new TypeError("Số tim phải là số nguyên từ 0 đến 5.");
    }
    const profileSnapshot = await db.collection("studyProfiles").doc(uid).get();
    const gems = currentGemBalance(profileSnapshot.data()?.gems);
    const resources = await pocketbaseStore.mirrorResources(uid, {
      hearts,
      gems,
      sourceRevision: firestoreRevision(profileSnapshot)
    });
    return { resources };
  }
  if (action === "pocketbase-farm-get") {
    const record = await pocketbaseStore.getFarm(uid);
    return { farm: record?.farm || null };
  }
  if (action === "pocketbase-leaderboard-list") {
    const weekStart = body.weekStart;
    const scope = body.scope;
    if (weekStart !== weekKey() || (scope !== "all" && !GRADES.has(String(scope)))) {
      throw new TypeError("Tuần hoặc khối bảng xếp hạng không hợp lệ.");
    }
    const records = await pocketbaseStore.listLeaderboard(weekStart, scope);
    return {
      entries: records.items.map((record) => ({
        uid: record.firebase_uid,
        displayName: record.display_name || SAFE_DEFAULT_DISPLAY_NAME,
        grade: record.grade || "",
        avatar: record.avatar || "default",
        pet: record.pet || "",
        frame: record.frame === "rainbow" ? "rainbow" : "",
        points: Math.max(0, Number(record.points) || 0),
        updatedAt: record.updated_at || ""
      }))
    };
  }
  if (action === "pocketbase-feedback-list") {
    const records = await pocketbaseStore.listFeedback();
    return {
      feedback: records.items.map((record) => ({
        id: record.feedback_id,
        text: record.text,
        displayName: record.display_name || SAFE_DEFAULT_DISPLAY_NAME,
        createdAt: record.created_at || ""
      })).filter((record) => typeof record.text === "string"
        && isCivilFeedback(record.text)
        && isAppropriateDisplayName(record.displayName))
    };
  }
  if (action === "pocketbase-poll-stats") {
    const lessonId = validDocumentId(body.lessonId) ? body.lessonId : "general";
    const record = await pocketbaseStore.getPollStats(lessonId);
    if (!record) return { stats: null };
    const votes = Math.max(0, Number(record.votes) || 0);
    const satisfactionTotal = Math.max(0, Number(record.satisfaction_total) || 0);
    return {
      stats: {
        votes,
        satisfactionTotal,
        satisfaction: votes ? Math.round(satisfactionTotal / votes) : 0,
        satisfactionCounts: record.satisfaction_counts || emptySatisfactionCounts(),
        options: record.options || {}
      }
    };
  }
  if (action === "pocketbase-poll-votes-list") {
    const lessonId = validDocumentId(body.lessonId) ? body.lessonId : "";
    if (!lessonId) throw new TypeError("Mã bài khảo sát không hợp lệ.");
    return { votes: await pocketbaseStore.listPollVotes(uid, lessonId) };
  }
  throw new TypeError("Thao tác PocketBase không hợp lệ.");
}

function refreshFarmWeather(state, now) {
  if (state.weatherAt && now - state.weatherAt < 30 * 60 * 1000) return false;
  const weather = ["sunny", "rain", "breeze", "fog", "dusk"].filter((item) => item !== state.weather);
  state.weather = weather[Math.floor(Math.random() * weather.length)];
  state.weatherAt = now;
  return true;
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Phương thức không được hỗ trợ." });
  }
  if (!sameOrigin(req)) return json(res, 403, { error: "Yêu cầu không cùng nguồn với StudyMap." });
  const headers = req.headers || {};
  if (!headers["content-type"]?.startsWith("application/json")) {
    return json(res, 415, { error: "Yêu cầu phải sử dụng application/json." });
  }
  if (Number(headers["content-length"] || 0) > 24_000) {
    return json(res, 413, { error: "Dữ liệu gửi lên vượt quá giới hạn." });
  }

  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return json(res, 400, { error: "Nội dung yêu cầu JSON không hợp lệ." });
  }
  const { action } = req.body;
  if (action === "pocketbase-status") {
    if (!pocketbaseStore.isConfigured()) {
      return json(res, 200, { enabled: false, healthy: false });
    }
    try {
      await pocketbaseStore.checkHealth();
      return json(res, 200, { enabled: true, healthy: true });
    } catch (error) {
      console.warn("PocketBase is configured but its health check failed:", error.message);
      return json(res, 200, { enabled: false, healthy: false });
    }
  }
  const publicActions = new Set([
    "leaderboard",
    "poll-stats",
    "feedback-list",
    "pocketbase-leaderboard-list",
    "pocketbase-feedback-list",
    "pocketbase-poll-stats"
  ]);
  let supabaseLeaderboardFallback = null;
  let supabaseFeedbackFallback = null;
  let authenticatedUid = null;
  let app;
  try {
    if (publicActions.has(action)) {
      try {
        const sharedData = await readSupabaseAction(action, req.body);
        if (action === "leaderboard") {
          supabaseLeaderboardFallback = sharedData;
          if (sharedData?.entries?.length) {
            try {
              if (pocketbaseStore.isConfigured()) {
                await pocketbaseStore.mirrorLeaderboardEntries(
                  sharedData.entries,
                  sharedData.week || weekKey(),
                  req.body.scope
                );
              }
            } catch (error) {
              console.warn("Could not mirror the Supabase leaderboard snapshot to PocketBase:", error.message);
            }
            return json(res, 200, sharedData);
          }
        } else if (action === "feedback-list") {
          supabaseFeedbackFallback = sharedData;
        } else if (sharedData) {
          if (action === "poll-stats") {
            try {
              if (pocketbaseStore.isConfigured()) {
                await pocketbaseStore.mirrorPollStats(req.body.lessonId || "general", sharedData);
              }
            } catch (error) {
              console.warn("Could not mirror the Supabase poll stats to PocketBase:", error.message);
            }
          }
          return json(res, 200, sharedData);
        }
      } catch (error) {
        if (!(error instanceof SupabaseRequestError)) throw error;
        console.warn(`Supabase ${action} unavailable; using Firebase fallback:`, error.message);
      }
    }
    app = await firebase();
    const db = getFirestore(app);
    const user = publicActions.has(action) ? null : await authenticatedUser(req, app);
    if (!publicActions.has(action) && !user) {
      return json(res, 401, { error: "Hãy đăng nhập Google hoặc bắt đầu phiên bình chọn khách." });
    }
    const uid = user?.uid;
    authenticatedUid = uid || null;

    if (typeof action === "string" && action.startsWith("pocketbase-")) {
      if (!pocketbaseStore.isConfigured()) {
        return json(res, 503, { error: "PocketBase chưa được cấu hình trên máy chủ." });
      }
      try {
        const result = await handlePocketBaseAction(action, req.body, uid, db);
        return json(res, 200, result);
      } catch (error) {
        console.error("PocketBase bridge request failed:", error);
        if (error instanceof TypeError) return json(res, 400, { error: error.message });
        return json(res, 503, { error: "PocketBase tạm thời không khả dụng. Dữ liệu chính StudyMap vẫn đang được giữ nguyên." });
      }
    }

    if (DISABLED_SOCIAL_ACTIONS.has(action)) {
      return json(res, 410, { error: CHAT_DISABLED_MESSAGE });
    }

    const aiRateLimits = {
      "profile-update": 5
    };
    if (uid && Object.hasOwn(aiRateLimits, action)) {
      const allowed = await consumeAiRateLimit(
        db,
        req,
        uid,
        action,
        aiRateLimits[action],
        60_000
      );
      if (!allowed) {
        return json(res, 429, { error: "Bạn thao tác quá nhanh. Hãy đợi một phút rồi thử lại nhé." });
      }
    }

    if (action === "leaderboard") {
      const scope = req.body.scope;
      if (scope !== "all" && !GRADES.has(String(scope))) return json(res, 400, { error: "Khối học không hợp lệ." });
      const currentWeek = weekKey();
      const entries = await getWeeklyRankedEntries(
        db.collection("studyWeeklyLeaderboards").doc(`${currentWeek}_${scope}`).collection("entries"),
        30
      );
      const profileSnapshots = await db.getAll(
        ...entries.docs.map((entry) => db.collection("studyProfiles").doc(entry.id))
      );
      const profilesByUid = new Map(profileSnapshots.map((snapshot) => [snapshot.id, snapshot]));
      const publicEntries = entries.docs.map((entry) => ({
        ...publicLeaderboardRow(entry, profilesByUid.get(entry.id)),
        updatedAt: entry.data().updatedAt?.toDate?.().toISOString() || ""
      }));
      await seedSupabaseLeaderboard(publicEntries, currentWeek, scope);
      const weekEnd = new Date(`${currentWeek}T00:00:00.000Z`);
      weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
      return json(res, 200, {
        entries: publicEntries,
        week: currentWeek,
        weekEndsAt: weekEnd.toISOString()
      });
    }

    if (action === "poll-stats") {
      const lessonId = validDocumentId(req.body.lessonId) ? req.body.lessonId : "general";
      const pollRef = db.collection("studyPolls").doc(lessonId);
      let snapshot = await pollRef.get();
      const pollData = snapshot.exists ? snapshot.data() : {};
      if (Number(pollData.shardsCompactedVersion) < POLL_SHARD_COMPACTION_VERSION) {
        await compactLegacyPollShards(db, pollRef, lessonId, pollData);
        snapshot = await pollRef.get();
      }
      const shardSnapshot = await pollRef.collection("shards").get();
      const data = snapshot.exists ? snapshot.data() : {};
      const shardData = shardSnapshot.docs.map((shard) => shard.data());
      const sumField = (field) => shardData.reduce((total, shard) => total + Math.max(0, Number(shard[field]) || 0), 0);
      const votes = Math.max(0, Number(data.votes) || 0) + sumField("votes");
      const counts = { ...(data.counts || {}) };
      for (const key of POLL_OPTIONS) {
        counts[key] = Math.max(0, Number(counts[key]) || 0)
          + shardData.reduce((total, shard) => total + Math.max(0, Number(shard.counts?.[key]) || 0), 0);
      }
      let satisfactionCounts = data.satisfactionCounts;
      if (!satisfactionCounts && votes > 0) {
        const recoveredCounts = await recoverSatisfactionCounts(db, lessonId);
        satisfactionCounts = await db.runTransaction(async (transaction) => {
          const current = await transaction.get(pollRef);
          if (!current.exists) return recoveredCounts;
          const currentData = current.data();
          if (currentData.satisfactionCounts) return currentData.satisfactionCounts;
          transaction.set(pollRef, { satisfactionCounts: recoveredCounts }, { merge: true });
          return recoveredCounts;
        });
      }
      satisfactionCounts = { ...(satisfactionCounts || emptySatisfactionCounts()) };
      for (const rating of [1, 2, 3, 4, 5]) {
        satisfactionCounts[rating] = Math.max(0, Number(satisfactionCounts[rating]) || 0)
          + shardData.reduce((total, shard) => total + Math.max(0, Number(shard.satisfactionCounts?.[rating]) || 0), 0);
      }
      const satisfactionTotal = Math.max(0, Number(data.satisfactionTotal) || 0) + sumField("satisfactionTotal");
      const stats = {
        votes,
        satisfactionTotal,
        satisfaction: votes ? Math.round(satisfactionTotal / votes) : 0,
        satisfactionCounts: Object.fromEntries([1, 2, 3, 4, 5].map((rating) => [
          rating,
          Math.max(0, Number(satisfactionCounts[rating]) || 0)
        ])),
        options: Object.fromEntries([...POLL_OPTIONS].map((key) => [key, Math.max(0, Number(counts[key]) || 0)]))
      };
      await seedSupabasePollStats(lessonId, stats);
      return json(res, 200, stats);
    }

    if (action === "feedback-list") {
      const snapshot = await db.collection("studyFeedback").orderBy("createdAt", "desc").limit(100).get();
      const firebaseFeedback = snapshot.docs.map((item) => ({
        id: deterministicUuid(item.id),
        uid: typeof item.data().uid === "string" && item.data().uid ? item.data().uid : `legacy-${item.id}`,
        text: item.data().text,
        displayName: item.data().displayName || "Học sinh StudyMap",
        createdAt: item.data().createdAt?.toDate?.().toISOString() || ""
      })).filter((item) => typeof item.text === "string"
        && isCivilFeedback(item.text)
        && isCivilFeedback(item.displayName));
      const publicFeedback = mergePublicFeedback(
        supabaseFeedbackFallback?.feedback || [],
        firebaseFeedback
      );
      await seedSupabaseFeedback(firebaseFeedback);
      if (pocketbaseStore.isConfigured() && supabaseFeedbackFallback?.feedback?.length) {
        const firebaseIds = new Set(firebaseFeedback.map((item) => item.id));
        try {
          await Promise.all(supabaseFeedbackFallback.feedback
            .filter((item) => !firebaseIds.has(item.id))
            .map((item) => pocketbaseStore.mirrorFeedback({
              feedbackId: item.id,
              uid: item.uid,
              text: item.text,
              displayName: item.displayName,
              createdAt: item.createdAt
            })));
        } catch (error) {
          console.warn("Could not mirror Supabase-only feedback to PocketBase:", error.message);
        }
      }
      return json(res, 200, {
        feedback: publicFeedback.map(({ text, displayName, createdAt }) => ({
          text, displayName, createdAt
        }))
      });
    }

    const profileRef = db.collection("studyProfiles").doc(uid);
    const profileRequiredActions = new Set([
      "profile-get",
      "profile-update",
      "weekly-reward-status",
      "claim-weekly-reward"
    ]);
    const profileSnapshot = profileRequiredActions.has(action) ? await profileRef.get() : null;
    const profile = profileSnapshot?.exists
      ? profileSnapshot.data()
      : defaultProfile(uid, user.name, req.body.grade, req.body.legacyGems);

    if (action === "profile-get") {
      const verifiedProfile = profile.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
        ? profile
        : await verifyProfileDisplayName(profile);
      const needsProfileUpgrade = !profileSnapshot.exists
        || profile.displayNameModerationVersion !== DISPLAY_NAME_MODERATION_VERSION;
      if (needsProfileUpgrade) {
        await profileRef.set(verifiedProfile, { merge: true });
        await updateLeaderboard(db, uid, verifiedProfile);
      }
      await mirrorFirebaseAccountSnapshot(db, uid, { includeFarm: false });
      return json(res, 200, { profile: { ...verifiedProfile, createdAt: undefined, updatedAt: undefined } });
    }

    if (action === "profile-update") {
      const displayName = typeof req.body.displayName === "string" ? req.body.displayName.trim() : "";
      const grade = String(req.body.grade || "");
      const avatar = String(req.body.avatar || "default");
      const pet = String(req.body.pet || "");
      if (!displayName || displayName.length > 40
        || !GRADES.has(grade) || !AVATARS.has(avatar) || !PETS.has(pet)) {
        return json(res, 400, { error: "Tên, khối hoặc vật phẩm hồ sơ không hợp lệ." });
      }
      if (!isAppropriateDisplayName(displayName)) {
        return json(res, 422, { error: "Tên hiển thị chưa phù hợp, hãy chọn tên văn minh hơn nhé." });
      }
      let moderation;
      try {
        moderation = await moderateUserText(displayName, "displayName");
      } catch (error) {
        if (!(error instanceof ModerationUnavailableError)) throw error;
        return json(res, 503, { error: error.message });
      }
      if (!moderation.allowed) {
        return json(res, 422, { error: "Tên hiển thị chưa phù hợp, hãy chọn tên văn minh hơn nhé." });
      }
      if (!(profile.owned || ["default"]).includes(avatar)
        || (pet && !BASIC_PETS.has(pet) && !(profile.owned || []).includes(pet))) {
        return json(res, 403, { error: "Bạn chưa mở khóa vật phẩm này." });
      }
      const updated = {
        ...profile,
        displayName,
        displayNameModerationVersion: DISPLAY_NAME_MODERATION_VERSION,
        grade,
        avatar,
        pet,
        updatedAt: FieldValue.serverTimestamp()
      };
      await profileRef.set(updated, { merge: true });
      await updateLeaderboard(db, uid, updated);
      await mirrorFirebaseAccountSnapshot(db, uid, { includeFarm: false });
      return json(res, 200, { profile: { ...updated, createdAt: undefined, updatedAt: undefined } });
    }

    if (action === "answer-submit") {
      const day = dateKey();
      const userAllowed = await consumeRateLimit(
        db,
        `user:${uid}`,
        "answer-submit",
        35,
        60_000
      );
      if (!userAllowed) {
        return json(res, 429, { error: "Bạn nhận thưởng quá nhanh. Hãy đợi một phút rồi thử lại nhé." });
      }
      const ip = clientIp(req);
      if (ip) {
        const ipAllowed = await consumeRateLimit(db, `ip:${ip}`, "answer-submit", 60, 60_000);
        if (!ipAllowed) {
          return json(res, 429, { error: "Thiết bị này gửi yêu cầu nhận thưởng quá nhanh. Hãy thử lại sau nhé." });
        }
      }
      const verifiedAnswer = verifyAnswerProof(req.body.proof);
      if (!verifiedAnswer) {
        return json(res, 422, { error: "Không xác minh được đáp án từ ngân hàng câu hỏi chính thức." });
      }
      const attemptId = req.body.attemptId;
      if (typeof attemptId !== "string" || !/^[A-Za-z0-9_-]{16,80}$/.test(attemptId)) {
        return json(res, 400, { error: "Mã lượt trả lời không hợp lệ. Hãy tải lại trang và thử lại." });
      }
      const claimId = answerClaimId(uid, day, verifiedAnswer.questionId, attemptId);
      const claimRef = db.collection("studyRewardClaims").doc(`${uid}_${day}_${claimId}`);
      const lessonClaimRef = db.collection("studyRewardClaims").doc(`${uid}_lesson_${day}`);
      const usageRef = db.collection("studyRewardUsage").doc(`${uid}_${day}`);
      const previousUsageRef = db.collection("studyRewardUsage").doc(`${uid}_${previousDateKey(day)}`);
      const farmRef = db.collection("studyFarms").doc(uid);
      const result = await db.runTransaction(async (transaction) => {
        const [claim, lessonClaim, usage, current, farmSnapshot, previousUsage] = await Promise.all([
          transaction.get(claimRef),
          transaction.get(lessonClaimRef),
          transaction.get(usageRef),
          transaction.get(profileRef),
          transaction.get(farmRef),
          transaction.get(previousUsageRef)
        ]);
        const usageData = usage.exists ? usage.data() : { answer: 0, lesson: 0 };
        if (claim.exists) {
          return {
            duplicate: true,
            answerCount: Number(usageData.answer) || 0,
            profile: current.exists ? current.data() : profile
          };
        }
        const answerRule = DAILY_REWARD_LIMITS.answer;
        const source = current.exists ? current.data() : profile;
        const answerCount = (Number(usageData.answer) || 0) + 1;
        const milestoneBonus = answerMilestoneBonus(answerCount);
        const earnsDailyStudyReward = !lessonClaim.exists
          && (Number(usageData.lesson) || 0) < 1;
        const lessonStreak = earnsDailyStudyReward
          ? (Number(previousUsage.data()?.lessonStreak) || 0) + 1
          : Number(usageData.lessonStreak) || 0;
        const lessonBonus = earnsDailyStudyReward
          ? DAILY_REWARD_LIMITS.lesson.gems + lessonStreakBonus(lessonStreak)
          : 0;
        const totalPoints = answerRule.points
          + (earnsDailyStudyReward ? DAILY_REWARD_LIMITS.lesson.points : 0);
        const week = weekKey();
        const weeklyGradeRef = db.collection("studyWeeklyLeaderboards").doc(`${week}_${source.grade}`)
          .collection("entries").doc(uid);
        const weeklyAllRef = db.collection("studyWeeklyLeaderboards").doc(`${week}_all`)
          .collection("entries").doc(uid);
        const [weeklyGrade, weeklyAll] = await Promise.all([
          transaction.get(weeklyGradeRef), transaction.get(weeklyAllRef)
        ]);
        const updated = {
          ...source,
          gems: Math.max(0, Number(source.gems) || 0) + answerRule.gems + milestoneBonus + lessonBonus,
          points: Math.max(0, Number(source.points) || 0) + totalPoints,
          updatedAt: FieldValue.serverTimestamp()
        };
        let updatedFarm = null;
        let seedGranted = false;
        if (earnsDailyStudyReward) {
          updatedFarm = farmState(farmSnapshot.exists ? farmSnapshot.data() : null);
          seedGranted = updatedFarm.seeds.carrot < 99;
          if (seedGranted) updatedFarm.seeds.carrot += 1;
        }
        transaction.set(profileRef, updated, { merge: true });
        if (updatedFarm) transaction.set(farmRef, updatedFarm, { merge: true });
        transaction.set(usageRef, {
          ...usageData,
          answer: answerCount,
          lesson: (Number(usageData.lesson) || 0) + (earnsDailyStudyReward ? 1 : 0),
          ...(earnsDailyStudyReward ? { lessonStreak } : {}),
          updatedAt: FieldValue.serverTimestamp()
        });
        transaction.create(claimRef, {
          uid,
          kind: "answer",
          questionId: verifiedAnswer.questionId,
          createdAt: FieldValue.serverTimestamp()
        });
        if (earnsDailyStudyReward) {
          transaction.create(lessonClaimRef, {
            uid,
            kind: "verified-study-day",
            createdAt: FieldValue.serverTimestamp()
          });
        }
        const weeklyRow = (snapshot) => ({
          uid,
          displayName: updated.displayName,
          grade: updated.grade,
          avatar: updated.avatar,
          pet: updated.pet,
          frame: updated.frame === "rainbow" ? "rainbow" : "",
          points: Math.max(0, Number(snapshot.data()?.points) || 0) + totalPoints,
          updatedAt: FieldValue.serverTimestamp()
        });
        const gradeRow = weeklyRow(weeklyGrade);
        const allRow = weeklyRow(weeklyAll);
        transaction.set(weeklyGradeRef, gradeRow);
        transaction.set(weeklyAllRef, allRow);
        return {
          duplicate: false,
          profile: updated,
          week,
          gradeWeeklyPoints: gradeRow.points,
          allWeeklyPoints: allRow.points,
          farm: updatedFarm,
          seedGranted,
          answerCount,
          lessonStreak: earnsDailyStudyReward ? lessonStreak : null,
          lessonRewardClaimed: earnsDailyStudyReward
        };
      });
      if (!result.duplicate) {
        await updateLeaderboard(db, uid, result.profile);
        await Promise.all([
          mirrorWeeklyLeaderboard(uid, result.profile, result.week, result.profile.grade, result.gradeWeeklyPoints),
          mirrorWeeklyLeaderboard(uid, result.profile, result.week, "all", result.allWeeklyPoints)
        ]);
      }
      await mirrorFirebaseAccountSnapshot(db, uid);
      return json(res, 200, {
        claimed: !result.duplicate,
        capped: false,
        gems: Math.max(0, Number(result.profile.gems) || 0),
        points: Math.max(0, Number(result.profile.points) || 0),
        answerCount: Number.isInteger(result.answerCount) ? result.answerCount : null,
        lessonStreak: result.lessonStreak,
        lessonRewardClaimed: Boolean(result.lessonRewardClaimed),
        farmSeeds: result.farm ? result.farm.seeds : null,
        seedGranted: Boolean(result.seedGranted)
      });
    }

    if (action === "shop-redeem") {
      const itemId = String(req.body.itemId || "");
      const item = SHOP_ITEMS[itemId];
      if (!item) return json(res, 400, { error: "Vật phẩm cửa hàng không hợp lệ." });
      const ownedRef = db.collection("studyOwnedItems").doc(`${uid}_${item.value}`);
      const result = await db.runTransaction(async (transaction) => {
        const [current, owned] = await Promise.all([transaction.get(profileRef), transaction.get(ownedRef)]);
        const data = current.exists ? current.data() : profile;
        if (owned.exists) return { error: "Bạn đã sở hữu vật phẩm này.", profile: data };
        if (item.kind === "pet") {
          const petCount = (data.owned || []).filter((value) => COLLECTIBLE_PETS.has(value)).length;
          if (petCount >= PET_COLLECTION_LIMIT) return { error: `Bộ sưu tập đã đủ ${PET_COLLECTION_LIMIT} pet.`, profile: data };
        }
        if ((Number(data.gems) || 0) < item.cost) return { error: "Chưa đủ kim cương.", profile: data };
        const updated = { ...data, gems: data.gems - item.cost, owned: [...new Set([...(data.owned || ["default"]), item.value])] };
        transaction.set(profileRef, updated, { merge: true });
        transaction.create(ownedRef, { uid, itemId, createdAt: FieldValue.serverTimestamp() });
        return { profile: updated };
      });
      if (result.error) return json(res, 409, { error: result.error, gems: result.profile.gems });
      await mirrorFirebaseAccountSnapshot(db, uid, { includeFarm: false });
      return json(res, 200, { profile: { gems: result.profile.gems, owned: result.profile.owned } });
    }

    if (action === "pet-sell") {
      const pet = String(req.body.pet || "");
      const item = Object.values(SHOP_ITEMS).find((candidate) => candidate.kind === "pet" && candidate.value === pet);
      if (!item) return json(res, 400, { error: "Chỉ có thể bán pet thường đã đổi từ cửa hàng." });
      const ownedRef = db.collection("studyOwnedItems").doc(`${uid}_${pet}`);
      const result = await db.runTransaction(async (transaction) => {
        const current = await transaction.get(profileRef);
        const owned = await transaction.get(ownedRef);
        const data = current.exists ? current.data() : profile;
        if (!(data.owned || []).includes(pet)) return { error: "Bạn chưa sở hữu pet này.", profile: data };
        if (data.pet === pet) return { error: "Hãy đổi sang pet khác trước khi bán pet đang đồng hành.", profile: data };
        const updated = {
          ...data,
          gems: Math.max(0, Number(data.gems) || 0) + Math.floor(item.cost / 2),
          owned: data.owned.filter((value) => value !== pet),
          updatedAt: FieldValue.serverTimestamp()
        };
        transaction.set(profileRef, updated, { merge: true });
        if (owned.exists) transaction.delete(ownedRef);
        return { profile: updated };
      });
      if (result.error) return json(res, 409, { error: result.error });
      await mirrorFirebaseAccountSnapshot(db, uid, { includeFarm: false });
      return json(res, 200, { profile: { gems: result.profile.gems, owned: result.profile.owned } });
    }

    if (action === "game-purchase") {
      const type = String(req.body.type || "");
      const cost = GAME_PURCHASES[type];
      if (!cost || Number(req.body.cost) !== cost) return json(res, 400, { error: "Vật phẩm cửa hàng không hợp lệ." });
      const result = await db.runTransaction(async (transaction) => {
        const current = await transaction.get(profileRef);
        const data = current.exists ? current.data() : profile;
        if ((Number(data.gems) || 0) < cost) return { error: "Chưa đủ kim cương.", profile: data };
        const updated = { ...data, gems: Number(data.gems) - cost, updatedAt: FieldValue.serverTimestamp() };
        transaction.set(profileRef, updated, { merge: true });
        return { profile: updated };
      });
      if (result.error) return json(res, 409, { error: result.error, gems: result.profile.gems });
      await mirrorFirebaseAccountSnapshot(db, uid, { includeFarm: false });
      return json(res, 200, { gems: result.profile.gems });
    }

    if (action === "claim-limited") {
      const itemId = String(req.body.itemId || "");
      if (itemId === "top-dragon") {
        return json(res, 403, { error: "Vật phẩm bí mật chỉ được trao trực tiếp qua quà đua hạng tuần." });
      }
      const reward = LIMITED_REWARDS[itemId];
      if (!reward) return json(res, 400, { error: "Phần thưởng giới hạn không tồn tại." });
      const seasonRef = db.collection("studyLimitedRewards").doc(`${reward.season}_${itemId}`);
      const ownedRef = db.collection("studyOwnedItems").doc(`${uid}_${reward.value}`);
      const result = await db.runTransaction(async (transaction) => {
        const [current, season, owned] = await Promise.all([
          transaction.get(profileRef), transaction.get(seasonRef), transaction.get(ownedRef)
        ]);
        const data = current.exists ? current.data() : profile;
        const seasonData = season.exists ? season.data() : { claimed: 0 };
        const requiredPoints = 500;
        if ((Number(data.points) || 0) < requiredPoints) return { error: `Cần đạt ${requiredPoints} điểm học tập để nhận.` };
        if (owned.exists) return { error: "Tài khoản đã nhận phần thưởng này rồi." };
        if ((Number(seasonData.claimed) || 0) >= reward.maximum) return { error: "Phần quà giới hạn của mùa này đã hết." };
        const updated = { ...data, owned: [...new Set([...(data.owned || ["default"]), reward.value])] };
        transaction.set(profileRef, updated, { merge: true });
        transaction.set(seasonRef, { claimed: (Number(seasonData.claimed) || 0) + 1, maximum: reward.maximum, season: reward.season });
        transaction.create(ownedRef, { uid, itemId, season: reward.season, createdAt: FieldValue.serverTimestamp() });
        return { profile: updated, claimed: seasonData.claimed + 1 };
      });
      if (result.error) return json(res, 409, { error: result.error });
      await mirrorFirebaseAccountSnapshot(db, uid, { includeFarm: false });
      return json(res, 200, { owned: result.profile.owned, claimed: result.claimed, maximum: reward.maximum });
    }

    if (action === "weekly-reward-status" || action === "claim-weekly-reward") {
      const requestedWeek = req.body.week || priorWeekKey(weekKey());
      if (!validWeekKey(requestedWeek)) return json(res, 400, { error: "Tuần nhận quà không hợp lệ hoặc chưa kết thúc." });
      const grade = profile.grade;
      const entriesRef = db.collection("studyWeeklyLeaderboards").doc(`${requestedWeek}_${grade}`).collection("entries");
      const ranked = await getWeeklyRankedEntries(entriesRef, 3);
      const rank = ranked.docs.findIndex((entry) => entry.id === uid) + 1;
      const claimRef = db.collection("studyWeeklySeedClaims").doc(`${requestedWeek}_${grade}_${uid}`);
      const petOwnedRefs = WEEKLY_MYSTERY_PETS.map((petId) => db.collection("studyOwnedItems").doc(`${uid}_${petId}`));
      const topPetReward = LIMITED_REWARDS["top-dragon"];
      const topPetSeasonRef = db.collection("studyLimitedRewards").doc(`${topPetReward.season}_top-dragon`);
      const [claimSnapshot, topPetSeason, ...petOwnedSnapshots] = await Promise.all([
        claimRef.get(), topPetSeasonRef.get(), ...petOwnedRefs.map((ref) => ref.get())
      ]);
      const topPetAvailable = (Number(topPetSeason.data()?.claimed) || 0) < topPetReward.maximum;
      const petOwnedIds = new Set(petOwnedSnapshots.flatMap((snapshot, index) => snapshot.exists ? [WEEKLY_MYSTERY_PETS[index]] : []));
      const petCapacityAvailable = (profile.owned || []).filter((value) => COLLECTIBLE_PETS.has(value)).length < PET_COLLECTION_LIMIT;
      const mysteryPetId = selectWeeklyMysteryPet(
        requestedWeek,
        new Set(profile.owned || []),
        petOwnedIds,
        petCapacityAvailable,
        topPetAvailable
      );
      const weeklyReward = weeklyRewardFor(requestedWeek);
      const award = rank ? (rank === 1 ? weeklyReward.topSeed : weeklyReward.otherSeed) : "";
      if (action === "weekly-reward-status") {
        const claimedReward = claimSnapshot.exists ? claimSnapshot.data() : {};
        return json(res, 200, {
          week: requestedWeek,
          rank: rank || null,
          award: claimSnapshot.exists ? claimedReward.award : award,
          claimed: claimSnapshot.exists,
          petAwarded: Boolean(claimedReward.petAwarded),
          petOwned: Boolean(claimedReward.petAwarded),
          petCapacityAvailable,
          petAvailable: !claimSnapshot.exists && rank === 1 && Boolean(mysteryPetId),
          eggAwarded: Boolean(claimedReward.eggAwarded ?? claimedReward.premiumEggAwarded),
          premiumEggAwarded: Boolean(claimedReward.premiumEggAwarded),
          points: ranked.docs[rank - 1]?.data()?.points || 0
        });
      }
      if (!rank || rank > 3) return json(res, 403, { error: "Tuần trước bạn chưa nằm trong Top 3 khối. Cùng cố gắng cho tuần này nhé!" });
      if (claimSnapshot.exists) return json(res, 409, { error: "Phần thưởng tuần này đã được nhận rồi." });
      const farmRef = db.collection("studyFarms").doc(uid);
      const awardResult = await db.runTransaction(async (transaction) => {
        const [farmSnapshot, currentProfile, existingClaim, topPetSeason, ...currentPetOwned] = await Promise.all([
          transaction.get(farmRef), transaction.get(profileRef), transaction.get(claimRef),
          transaction.get(topPetSeasonRef), ...petOwnedRefs.map((ref) => transaction.get(ref))
        ]);
        if (existingClaim.exists) return { error: "Phần thưởng tuần này đã được nhận rồi." };
        const state = farmState(farmSnapshot.exists ? farmSnapshot.data() : null);
        const seedType = rank === 1 ? weeklyReward.topSeed : weeklyReward.otherSeed;
        const seedLimit = 99;
        if (state.seeds[seedType] >= seedLimit) return { error: "Túi hạt giống tương ứng đã đầy. Hãy gieo bớt rồi nhận quà nhé." };
        const eggType = rank === 1 ? weeklyReward.egg : "";
        if (eggType && (Number(state.eggs[eggType]) || 0) >= 20) {
          return { error: "Kho trứng đã đầy. Hãy ấp một quả trước khi nhận quà nhé." };
        }
        state.seeds[seedType] += 1;
        const eggAwarded = Boolean(eggType);
        if (eggAwarded) {
          state.eggs[eggType] = (Number(state.eggs[eggType]) || 0) + 1;
        }
        let updatedProfile = currentProfile.exists ? currentProfile.data() : profile;
        let rainbowUnlocked = false;
        const currentPetOwnedIds = new Set(currentPetOwned.flatMap((snapshot, index) => snapshot.exists ? [WEEKLY_MYSTERY_PETS[index]] : []));
        const petCount = (updatedProfile.owned || []).filter((value) => COLLECTIBLE_PETS.has(value)).length;
        const currentTopPetAvailable = (Number(topPetSeason.data()?.claimed) || 0) < topPetReward.maximum;
        const mysteryPetId = rank === 1
          ? selectWeeklyMysteryPet(
            requestedWeek,
            new Set(updatedProfile.owned || []),
            currentPetOwnedIds,
            petCount < PET_COLLECTION_LIMIT,
            currentTopPetAvailable
          )
          : "";
        const petGranted = Boolean(mysteryPetId);
        if (petGranted) {
          updatedProfile = { ...updatedProfile, owned: [...new Set([...(updatedProfile.owned || ["default"]), mysteryPetId])] };
          transaction.create(db.collection("studyOwnedItems").doc(`${uid}_${mysteryPetId}`), {
            uid,
            itemId: mysteryPetId,
            ...(mysteryPetId === "top-dragon" ? { season: topPetReward.season } : {}),
            createdAt: FieldValue.serverTimestamp()
          });
          if (mysteryPetId === "top-dragon") {
            transaction.set(topPetSeasonRef, {
              claimed: (Number(topPetSeason.data()?.claimed) || 0) + 1,
              maximum: topPetReward.maximum,
              season: topPetReward.season
            });
          }
        }
        if (rank === 1) {
          const previousTwoWeeks = [priorWeekKey(requestedWeek), priorWeekKey(priorWeekKey(requestedWeek))];
          const previousTopEntries = await Promise.all(previousTwoWeeks.map((week) =>
            getWeeklyRankedEntries(
              db.collection("studyWeeklyLeaderboards").doc(`${week}_${grade}`).collection("entries"),
              1
            )
          ));
          const streak = 1 + previousTopEntries.filter((entries) => entries.docs[0]?.id === uid).length;
          if (streak >= 3 && updatedProfile.frame !== "rainbow") {
            rainbowUnlocked = true;
            updatedProfile = {
              ...updatedProfile,
              frame: "rainbow",
              ownedFrames: [...new Set([...(updatedProfile.ownedFrames || []), "rainbow"])]
            };
          }
        }
        if (petGranted || rainbowUnlocked) transaction.set(profileRef, updatedProfile, { merge: true });
        transaction.set(farmRef, state);
        transaction.create(claimRef, {
          uid,
          grade,
          rank,
          award: seedType,
          egg: eggType,
          petAwarded: petGranted,
          eggAwarded,
          premiumEggAwarded: eggType === "transcendent-egg",
          week: requestedWeek,
          points: ranked.docs[rank - 1].data().points,
          createdAt: FieldValue.serverTimestamp()
        });
        return { farm: state, profile: updatedProfile, rainbowUnlocked, petGranted, eggAwarded, premiumEggAwarded: eggType === "transcendent-egg" };
      });
      if (awardResult.error) return json(res, 409, { error: awardResult.error });
      if (awardResult.rainbowUnlocked || awardResult.petGranted) await updateLeaderboard(db, uid, awardResult.profile);
      await mirrorFirebaseAccountSnapshot(db, uid);
      return json(res, 200, {
        farm: awardResult.farm,
        profile: { frame: awardResult.profile.frame || "", owned: awardResult.profile.owned || ["default"] },
        rank,
        award,
        petGranted: awardResult.petGranted,
        eggAwarded: awardResult.eggAwarded,
        premiumEggAwarded: awardResult.premiumEggAwarded,
        rainbowUnlocked: awardResult.rainbowUnlocked
      });
    }

    if (action === "poll-vote") {
      if (user.firebase?.sign_in_provider === "anonymous") {
        return json(res, 403, { error: "Hãy đăng nhập Google để lưu bình chọn vào thống kê chung và mở lộ trình học riêng." });
      }
      const lessonId = validDocumentId(req.body.lessonId) ? req.body.lessonId : "general";
      const choices = [...new Set(Array.isArray(req.body.choices) ? req.body.choices.filter((choice) => POLL_OPTIONS.has(choice)) : [])];
      const satisfaction = Number(req.body.satisfaction);
      if (!choices.length || choices.length > POLL_OPTIONS.size
        || !Number.isInteger(satisfaction) || satisfaction < 1 || satisfaction > 5) {
        return json(res, 400, { error: "Chọn ít nhất một điểm yêu thích và mức độ hài lòng từ 1 đến 5." });
      }
      const pollRef = db.collection("studyPolls").doc(lessonId);
      const now = Date.now();
      const requestedVoteId = req.body.voteId;
      const voteId = typeof requestedVoteId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedVoteId)
        ? requestedVoteId
        : crypto.randomUUID();
      try {
        const supabaseResult = await supabaseRpc("studymap_submit_poll_vote", {
          p_firebase_uid: uid,
          p_lesson_id: lessonId,
          p_vote_id: voteId,
          p_choices: choices,
          p_satisfaction: satisfaction
        }, { timeoutMs: 8000 });
        if (supabaseResult?.rateLimited) {
          return json(res, 429, { error: "Bạn đã gửi tối đa 50 bình chọn trong 24 giờ gần đây. Hãy thử lại sau nhé." });
        }
        try {
          if (pocketbaseStore.isConfigured()) {
            await pocketbaseStore.mirrorPollVote({
              voteId,
              uid,
              lessonId,
              choices,
              satisfaction
            });
          }
        } catch (error) {
          console.warn("Could not mirror the poll vote to PocketBase:", error.message);
        }
        return json(res, 200, { ok: true, duplicate: Boolean(supabaseResult?.duplicate) });
      } catch (error) {
        if (!canFallbackWrite(error)) {
          if (!(error instanceof SupabaseRequestError)) throw error;
          console.error("Supabase could not confirm the poll write:", error.message);
          return json(res, 503, {
            error: error.status === 504
              ? "Supabase chưa xác nhận được bình chọn do hết thời gian chờ. Hãy thử lại sau để tránh tính trùng."
              : "Supabase chưa xác nhận được bình chọn. Hãy thử lại sau khi máy chủ hoạt động ổn định."
          });
        }
        console.warn("Supabase rejected the poll write before commit; using Firebase fallback:", error.message);
      }
      const voterRef = db.collection("studyPollVoters").doc(voteId);
      const rateLimitRef = db.collection("studyPollRateLimits").doc(uid);
      const shardRef = pollRef.collection("shards").doc(String(crypto.randomInt(POLL_SHARD_COUNT)));
      const result = await db.runTransaction(async (transaction) => {
        const existingVote = await transaction.get(voterRef);
        if (existingVote.exists) return { duplicate: true };
        const [rateLimit, shard] = await Promise.all([
          transaction.get(rateLimitRef),
          transaction.get(shardRef)
        ]);
        const rateLimitData = rateLimit.exists ? rateLimit.data() : {};
        const recentVotes = (Array.isArray(rateLimitData.voteTimestamps) ? rateLimitData.voteTimestamps : [])
          .map(Number)
          .filter((timestamp) => Number.isFinite(timestamp) && timestamp > now - 24 * 60 * 60 * 1000 && timestamp <= now);
        if (recentVotes.length >= 50) return { rateLimited: true };
        const data = shard.exists ? shard.data() : { counts: {}, votes: 0, satisfactionTotal: 0, satisfactionCounts: {} };
        const counts = { ...(data.counts || {}) };
        choices.forEach((choice) => { counts[choice] = (Number(counts[choice]) || 0) + 1; });
        const satisfactionCounts = { ...(data.satisfactionCounts || {}) };
        satisfactionCounts[satisfaction] = (Number(satisfactionCounts[satisfaction]) || 0) + 1;
        transaction.set(shardRef, {
          counts,
          votes: (Number(data.votes) || 0) + 1,
          satisfactionTotal: (Number(data.satisfactionTotal) || 0) + satisfaction,
          satisfactionCounts,
          updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        transaction.set(voterRef, {
          uid, lessonId, voteId, choices, satisfaction,
          shardId: shardRef.id, createdAt: FieldValue.serverTimestamp()
        });
        transaction.set(rateLimitRef, {
          voteTimestamps: [...recentVotes, now],
          updatedAt: FieldValue.serverTimestamp()
        }, { merge: true });
        return { accepted: true };
      });
      if (result.rateLimited) return json(res, 429, { error: "Bạn đã gửi tối đa 50 bình chọn trong 24 giờ gần đây. Hãy thử lại sau nhé." });
      if (!result.rateLimited) {
        try {
          if (pocketbaseStore.isConfigured()) {
            await pocketbaseStore.mirrorPollVote({
              voteId,
              uid,
              lessonId,
              choices,
              satisfaction
            });
          }
        } catch (error) {
          console.warn("Could not mirror the poll vote to PocketBase:", error.message);
        }
      }
      return json(res, 200, { ok: true, duplicate: Boolean(result.duplicate), syncPending: true });
    }

    if (action === "feedback-submit") {
      const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
      if (!text || text.length > 500) {
        return json(res, 400, { error: "Góp ý phải có từ 1 đến 500 ký tự." });
      }
      if (!isCivilFeedback(text)) return json(res, 422, { error: "Góp ý chưa phù hợp, bạn hãy dùng lời lẽ văn minh và tích cực hơn nhé." });
      let moderation;
      try {
        moderation = await moderateUserText(text, "feedback");
      } catch (error) {
        if (!(error instanceof ModerationUnavailableError)) throw error;
        return json(res, 503, { error: error.message });
      }
      if (!moderation.allowed) {
        return json(res, 422, { error: "Góp ý chưa phù hợp, bạn hãy dùng lời lẽ văn minh và tích cực hơn nhé." });
      }
      const verifiedProfile = profile.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
        ? profile
        : await verifyProfileDisplayName(profile);
      const requestedFeedbackId = req.body.feedbackId;
      const feedbackId = typeof requestedFeedbackId === "string"
        && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedFeedbackId)
        ? requestedFeedbackId
        : crypto.randomUUID();
      try {
        const supabaseResult = await supabaseRpc("studymap_submit_feedback", {
          p_firebase_uid: uid,
          p_id: feedbackId,
          p_text: text,
          p_display_name: verifiedProfile.displayName
        }, { timeoutMs: 8000 });
        if (supabaseResult?.rateLimited) {
          return json(res, 429, { error: "Bạn thao tác quá nhanh. Hãy đợi một phút rồi thử lại nhé." });
        }
        try {
          if (pocketbaseStore.isConfigured()) {
            await pocketbaseStore.mirrorFeedback({
              feedbackId,
              uid,
              text,
              displayName: verifiedProfile.displayName
            });
          }
        } catch (error) {
          console.warn("Could not mirror feedback to PocketBase:", error.message);
        }
        return json(res, 201, { saved: true, duplicate: Boolean(supabaseResult?.duplicate) });
      } catch (error) {
        if (!canFallbackWrite(error)) {
          if (!(error instanceof SupabaseRequestError)) throw error;
          console.error("Supabase could not confirm the feedback write:", error.message);
          return json(res, 503, {
            error: error.status === 504
              ? "Supabase chưa xác nhận được góp ý do hết thời gian chờ. Hãy kiểm tra danh sách trước khi gửi lại."
              : "Supabase chưa xác nhận được góp ý. Hãy thử lại sau khi máy chủ hoạt động ổn định."
          });
        }
        console.warn("Supabase rejected the feedback write before commit; using Firebase fallback:", error.message);
        const allowed = await consumeAiRateLimit(db, req, uid, action, 5, 60_000);
        if (!allowed) {
          return json(res, 429, { error: "Bạn thao tác quá nhanh. Hãy đợi một phút rồi thử lại nhé." });
        }
      }
      const feedbackRef = db.collection("studyFeedback").doc(feedbackId);
      const feedbackWrite = await db.runTransaction(async (transaction) => {
        const existing = await transaction.get(feedbackRef);
        if (existing.exists) {
          const value = existing.data();
          return {
            duplicate: value.uid === uid && value.text === text,
            conflict: value.uid !== uid || value.text !== text
          };
        }
        transaction.create(feedbackRef, {
          text,
          uid,
          displayName: verifiedProfile.displayName,
          createdAt: FieldValue.serverTimestamp()
        });
        return { duplicate: false, conflict: false };
      });
      if (feedbackWrite.conflict) return json(res, 409, { error: "Mã góp ý đã được dùng cho nội dung khác." });
      try {
        if (pocketbaseStore.isConfigured()) {
          await pocketbaseStore.mirrorFeedback({
            feedbackId,
            uid,
            text,
            displayName: verifiedProfile.displayName
          });
        }
      } catch (error) {
        console.warn("Could not mirror feedback to PocketBase:", error.message);
      }
      return json(res, 201, { saved: true, duplicate: feedbackWrite.duplicate, syncPending: true, feedbackId });
    }

    if (action === "farm-read") {
      const farmRef = db.collection("studyFarms").doc(uid);
      const state = await db.runTransaction(async (transaction) => {
        const farmSnapshot = await transaction.get(farmRef);
        const saved = farmSnapshot.exists ? farmSnapshot.data() : null;
        const current = farmState(saved);
        const now = Date.now();
        let changed = refreshFarmWeather(current, now) || !farmSnapshot.exists;
        if (!current.starterAnimalGranted) {
          if (!current.animals.length) {
            current.animals.push({
              id: crypto.randomUUID(),
              kind: "chicken",
              bornAt: now,
              lastCollectedAt: 0,
              lastBreedAt: now,
              happiness: 1
            });
          }
          current.starterAnimalGranted = true;
          changed = true;
        }
        current.plots.forEach((crop, index) => {
          if (!crop) return;
          const seedId = crop.seedId || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
          if ((Number(current.seeds[seedId]) || 0) >= 99
            || now - Number(crop.plantedAt) < 24 * 60 * 60 * 1000
            || now - Number(crop.lastSeedAt || crop.plantedAt) < 7 * 24 * 60 * 60 * 1000) return;
          current.seeds[seedId] += 1;
          current.plots[index] = { ...crop, seedId, lastSeedAt: now };
          changed = true;
        });
        const breeding = FARM_CATALOG.breedAnimals(
          current.animals,
          now,
          FARM_ANIMAL_LIMIT,
          () => crypto.randomUUID()
        );
        if (breeding.bredKind) {
          current.animals = breeding.animals;
          changed = true;
        }
        if (changed) transaction.set(farmRef, current);
        return current;
      });
      await mirrorFirebaseAccountSnapshot(db, uid, { includeProfile: false });
      return json(res, 200, {
        farm: state,
        shop: FARM_CATALOG.getFarmShopRotation(uid, Date.now(), state.shopPurchases)
      });
    }

    if (action === "farm-action") {
      const farmRef = db.collection("studyFarms").doc(uid);
      const operation = req.body.operation;
      const result = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(farmRef);
        const state = farmState(snapshot.exists ? snapshot.data() : null);
        const now = Date.now();
        refreshFarmWeather(state, now);
        let updatedGems = null;
        let earnedGems = null;
        if (operation === "buy-seed") {
          const seed = SEEDS_BY_ID.get(String(req.body.seedId || ""));
          if (!seed) return { error: "Hạt giống không hợp lệ." };
          const shop = FARM_CATALOG.getFarmShopRotation(uid, now, state.shopPurchases);
          if (!shop.seeds.some((offer) => offer.id === seed.id)) {
            return { error: "Hạt giống này không có trong đợt bán hiện tại. Cửa hàng sẽ đổi hàng sau tối đa 5 phút." };
          }
          const shopPurchases = FARM_CATALOG.recordFarmShopPurchase(state.shopPurchases, shop, "seeds", seed.id);
          if (!shopPurchases) return { error: "Hạt giống này đã hết hàng trong đợt hiện tại." };
          if ((Number(state.seeds[seed.id]) || 0) >= 99) return { error: "Túi hạt giống này đã đầy." };
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const gems = currentGemBalance(profileSnapshot.data()?.gems);
          if (gems < seed.price) return { error: `Cần ${seed.price} 💎 để mua hạt ${seed.name}.` };
          updatedGems = gems - seed.price;
          transaction.set(profileRef, { gems: updatedGems }, { merge: true });
          state.seeds[seed.id] = Math.min(99, (Number(state.seeds[seed.id]) || 0) + 1);
          state.shopPurchases = shopPurchases;
        } else if (operation === "buy-egg") {
          const egg = EGGS_BY_ID.get(String(req.body.eggId || ""));
          if (!egg || egg.leaderboardOnly || !Number.isFinite(egg.price)) {
            return { error: "Trứng Siêu Cấp chỉ dành cho Top 1 bảng xếp hạng tuần." };
          }
          const shop = FARM_CATALOG.getFarmShopRotation(uid, now, state.shopPurchases);
          if (!shop.eggs.some((offer) => offer.id === egg.id)) {
            return { error: "Trứng này không có trong đợt bán hiện tại. Cửa hàng sẽ đổi hàng sau tối đa 5 phút." };
          }
          const shopPurchases = FARM_CATALOG.recordFarmShopPurchase(state.shopPurchases, shop, "eggs", egg.id);
          if (!shopPurchases) return { error: "Trứng này đã hết hàng trong đợt hiện tại." };
          if ((Number(state.eggs[egg.id]) || 0) >= 20) return { error: "Kho trứng đã đầy." };
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const gems = currentGemBalance(profileSnapshot.data()?.gems);
          if (gems < egg.price) return { error: `Cần ${egg.price} 💎 để mua trứng ${egg.name}.` };
          updatedGems = gems - egg.price;
          transaction.set(profileRef, { gems: updatedGems }, { merge: true });
          state.eggs[egg.id] = Math.min(20, (Number(state.eggs[egg.id]) || 0) + 1);
          state.shopPurchases = shopPurchases;
        } else if (operation === "hatch-egg") {
          const eggIds = Array.isArray(req.body.eggs)
            ? req.body.eggs : Array(3).fill(String(req.body.eggId || ""));
          if (eggIds.length < 1 || eggIds.length > 3) return { error: "Mỗi mẻ cần chọn từ 1 đến 3 quả trứng." };
          const selectedEggs = eggIds.map((eggId) => EGGS_BY_ID.get(String(eggId)));
          if (selectedEggs.some((egg) => !egg)) return { error: "Có loại trứng không hợp lệ trong mẻ ấp." };
          if (state.incubatingEgg) return { error: "Ổ ấp đang có một quả trứng. Hãy đợi trứng nở trước nhé." };
          const selectedCounts = new Map();
          eggIds.forEach((eggId) => selectedCounts.set(eggId, (selectedCounts.get(eggId) || 0) + 1));
          for (const [eggId, count] of selectedCounts) {
            if ((Number(state.eggs[eggId]) || 0) < count) return { error: "Kho không đủ số trứng bạn đã chọn." };
          }
          const pets = selectedEggs.map((egg) => ({
            instanceId: crypto.randomUUID(),
            eggId: egg.id,
            petId: egg.petIds[Math.floor(Math.random() * egg.petIds.length)]
          }));
          if (pets.some((pet) => !PETS_BY_ID.has(pet.petId)
            || !EGGS_BY_ID.get(pet.eggId)?.petIds.includes(pet.petId))) {
            return { error: "Không thể ấp trứng lúc này." };
          }
          selectedCounts.forEach((count, eggId) => { state.eggs[eggId] -= count; });
          const hatchDuration = Math.max(...selectedEggs.map((egg) => egg.hatchMs));
          state.incubatingEgg = {
            instanceId: crypto.randomUUID(),
            eggId: eggIds[0],
            eggIds,
            pets,
            startedAt: now,
            hatchAt: now + hatchDuration
          };
        } else if (operation === "collect-hatched-egg") {
          const incubating = state.incubatingEgg;
          if (!incubating) return { error: "Ổ ấp hiện chưa có trứng." };
          if (now < Number(incubating.hatchAt)) return { error: "Trứng vẫn đang nở, hãy chờ thêm nhé." };
          if (state.pets.length + incubating.pets.length > 100) return { error: `Bộ sưu tập không còn đủ chỗ nhận ${incubating.pets.length} pet. Hãy gỡ bớt pet rồi nhận trứng nhé.` };
          if (incubating.pets.some((pet) => !PETS_BY_ID.has(pet.petId))) return { error: "Không tìm thấy pet vừa nở; trứng vẫn được giữ trong ổ ấp." };
          state.pets.push(...incubating.pets.map((pet) => ({
            instanceId: `${pet.instanceId}-pet`,
            kind: pet.petId,
            age: 1,
            happiness: 100
          })));
          state.incubatingEgg = null;
        } else if (operation === "sell-farm-pet") {
          const instanceId = String(req.body.instanceId || "");
          const pet = state.pets.find((item) => item.instanceId === instanceId);
          if (!pet) return { error: "Không tìm thấy pet này trong nông trại." };
          if (state.equippedPets.includes(instanceId)) return { error: "Hãy gỡ pet khỏi đội hình trước khi bán." };
          const config = PETS_BY_ID.get(pet.kind);
          if (!config || !Number.isSafeInteger(config.sellGems) || config.sellGems <= 0) return { error: "Pet này chưa có giá bán hợp lệ." };
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
          const gems = currentGemBalance(currentProfile.gems);
          updatedGems = Math.min(1_000_000_000, gems + config.sellGems);
          earnedGems = updatedGems - gems;
          state.pets = state.pets.filter((item) => item.instanceId !== instanceId);
          state.equippedPets = state.equippedPets.filter((id) => id !== instanceId);
          transaction.set(profileRef, { gems: updatedGems }, { merge: true });
        } else if (operation === "sell-produce") {
          const produceId = String(req.body.seedId || "");
          const seed = SEEDS_BY_ID.get(produceId);
          const sellGems = seed?.sellGems || FARM_PRODUCE_PRICES[produceId];
          if (!Number.isSafeInteger(sellGems) || sellGems <= 0) return { error: "Nông sản này chưa có giá bán hợp lệ." };
          const quantity = Number(state.produce[produceId]) || 0;
          if (quantity <= 0) return { error: "Bạn chưa có nông sản này để bán." };
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
          const sale = quantity * sellGems;
          const gems = currentGemBalance(currentProfile.gems);
          updatedGems = Math.min(1_000_000_000, gems + sale);
          earnedGems = updatedGems - gems;
          state.produce[produceId] = 0;
          transaction.set(profileRef, { gems: updatedGems }, { merge: true });
        } else if (operation === "sell-crop") {
          const slot = Number(req.body.slot);
          if (!Number.isInteger(slot) || slot < 0 || slot >= state.plots.length || !state.plots[slot]) {
            return { error: "Không có cây ở ô đất này để bán." };
          }
          const crop = state.plots[slot];
          const seed = SEEDS_BY_ID.get(crop.seedId);
          if (!seed || !Number.isSafeInteger(seed.sellGems) || seed.sellGems <= 0) return { error: "Cây này chưa có giá bán hợp lệ." };
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
          const gems = currentGemBalance(currentProfile.gems);
          updatedGems = Math.min(1_000_000_000, gems + seed.sellGems);
          earnedGems = updatedGems - gems;
          state.plots[slot] = null;
          transaction.set(profileRef, { gems: updatedGems }, { merge: true });
        } else if (operation === "remove-crop") {
          const slot = Number(req.body.slot);
          if (!Number.isInteger(slot) || slot < 0 || slot >= state.plots.length || !state.plots[slot]) {
            return { error: "Không có cây ở ô đất này để nhổ." };
          }
          state.plots[slot] = null;
        } else if (operation === "plant") {
          const slot = Math.floor(Number(req.body.slot));
          const seedId = String(req.body.seedId || (req.body.kind === "rare" ? "dragon-fruit" : "carrot"));
          const seed = SEEDS_BY_ID.get(seedId);
          if (!seed || !Number.isInteger(Number(req.body.slot)) || slot < 0 || slot >= 6 || state.plots[slot]) {
            return { error: "Ô đất hoặc hạt giống chưa sẵn sàng để trồng." };
          }
          if ((Number(state.seeds[seedId]) || 0) <= 0) return { error: "Bạn chưa có hạt giống phù hợp." };
          state.seeds[seedId] -= 1;
          state.plots[slot] = { seedId, kind: seed.rarity === "common" ? "common" : "rare", plantedAt: now, wateredAt: 0, lastSeedAt: now };
        } else if (operation === "water") {
          const slot = Math.floor(Number(req.body.slot));
          if (!Number.isInteger(Number(req.body.slot)) || slot < 0 || slot >= 6 || !state.plots[slot]) {
            return { error: "Không có cây ở ô đất này." };
          }
          state.plots[slot] = { ...state.plots[slot], wateredAt: now };
        } else if (operation === "harvest") {
          const slot = Math.floor(Number(req.body.slot));
          if (!Number.isInteger(Number(req.body.slot)) || slot < 0 || slot >= 6) {
            return { error: "Ô đất này không hợp lệ." };
          }
          const crop = state.plots[slot];
          if (!crop) return { error: "Ô đất này chưa có cây." };
          const seed = SEEDS_BY_ID.get(crop.seedId);
          const growTime = seed?.growMs || (crop.kind === "rare" ? 4 * 60 * 60 * 1000 : 60 * 60 * 1000);
          if (now - crop.plantedAt < growTime) return { error: "Cây vẫn đang lớn, mình chờ thêm một chút nhé." };
          if (!crop.wateredAt) return { error: "Cây cần được tưới trước khi thu hoạch." };
          const produceId = seed?.id || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
          state.produce[produceId] = Math.min(999, (Number(state.produce[produceId]) || 0) + 1);
          state.plots[slot] = seed?.harvest === "multiple"
            ? { ...crop, plantedAt: now, wateredAt: 0, lastHarvestAt: now }
            : null;
        } else if (operation === "buy-animal") {
          const kind = String(req.body.kind || "");
          const animal = ANIMAL_TYPES[kind];
          if (!animal) return { error: "Vật nuôi không hợp lệ." };
          if (state.animals.length >= FARM_ANIMAL_LIMIT) return { error: `Chuồng đã đủ ${FARM_ANIMAL_LIMIT} vật nuôi.` };
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const gems = currentGemBalance(profileSnapshot.data()?.gems);
          if (gems < animal.cost) return { error: `Cần ${animal.cost} 💎 để nhận nuôi ${kind}.` };
          updatedGems = gems - animal.cost;
          transaction.set(profileRef, { gems: updatedGems }, { merge: true });
          state.animals.push({ id: crypto.randomUUID(), kind, bornAt: now, lastCollectedAt: 0, lastBreedAt: now });
        } else if (operation === "collect") {
          const animal = state.animals.find((item) => item.id === req.body.animalId);
          if (!animal) return { error: "Không tìm thấy vật nuôi này." };
          const config = ANIMAL_TYPES[animal.kind];
          if (!config || now - Number(animal.lastCollectedAt || animal.bornAt) < config.interval) {
            return { error: "Nông sản chưa sẵn sàng, vật nuôi cần thêm thời gian." };
          }
          state.produce[config.product] = Math.min(99, (Number(state.produce[config.product]) || 0) + 1);
          state.animals = state.animals.map((item) => item.id === animal.id ? { ...item, lastCollectedAt: now } : item);
        } else if (operation === "care-all") {
          if (!state.animals.length) return { error: "Bạn chưa có vật nuôi để cho ăn." };
          const readyAnimals = state.animals.filter((item) =>
            now - Number(item.lastCareAt || 0) >= ANIMAL_CARE_COOLDOWN_MS
          );
          if (!readyAnimals.length) return { error: "Đàn vật nuôi đã được cho ăn; hãy quay lại sau nhé." };
          const readyIds = new Set(readyAnimals.map((item) => item.id));
          state.animals = state.animals.map((item) => readyIds.has(item.id)
            ? { ...item, happiness: Math.min(5, (Number(item.happiness) || 0) + 1), lastCareAt: now }
            : item);
        } else {
          return { error: "Thao tác nông trại không hợp lệ." };
        }
        transaction.set(farmRef, state);
        return {
          farm: state,
          shop: FARM_CATALOG.getFarmShopRotation(uid, now, state.shopPurchases),
          gems: updatedGems,
          earnedGems
        };
      });
      if (result.error) return json(res, 409, { error: result.error });
      await mirrorFirebaseAccountSnapshot(db, uid);
      return json(res, 200, {
        farm: result.farm,
        shop: result.shop,
        ...(result.gems === null ? {} : { gems: result.gems }),
        ...(result.earnedGems === null ? {} : { earnedGems: result.earnedGems })
      });
    }

    return json(res, 400, { error: "Thao tác StudyMap không hợp lệ." });
  } catch (error) {
    console.error("StudyMap API error:", error);
    if (action === "leaderboard" && supabaseLeaderboardFallback) {
      console.warn("Firebase leaderboard unavailable; returning the Supabase backup.");
      return json(res, 200, supabaseLeaderboardFallback);
    }
    if (action === "feedback-list" && supabaseFeedbackFallback) {
      console.warn("Firebase feedback unavailable; returning the Supabase backup.");
      try {
        if (pocketbaseStore.isConfigured()) {
          await Promise.all(supabaseFeedbackFallback.feedback.map((item) =>
            pocketbaseStore.mirrorFeedback({
              feedbackId: item.id,
              uid: "legacy-supabase",
              text: item.text,
              displayName: item.displayName,
              createdAt: item.createdAt
            })
          ));
        }
      } catch (fallbackError) {
        console.warn("Could not mirror the Supabase feedback backup to PocketBase:", fallbackError.message);
      }
      return json(res, 200, {
        feedback: supabaseFeedbackFallback.feedback.map(({ text, displayName, createdAt }) => ({
          text, displayName, createdAt
        }))
      });
    }
    if (pocketbaseStore.isConfigured()
      && ["leaderboard", "poll-stats", "feedback-list"].includes(action)) {
      try {
        const pocketbaseAction = {
          leaderboard: "pocketbase-leaderboard-list",
          "poll-stats": "pocketbase-poll-stats",
          "feedback-list": "pocketbase-feedback-list"
        }[action];
        const pocketbaseResult = await handlePocketBaseAction(
          pocketbaseAction,
          action === "leaderboard"
            ? { weekStart: weekKey(), scope: req.body.scope }
            : req.body,
          authenticatedUid,
          null
        );
        if (action === "leaderboard") {
          const weekEnd = new Date(`${weekKey()}T00:00:00.000Z`);
          weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
          return json(res, 200, {
            ...pocketbaseResult,
            week: weekKey(),
            weekEndsAt: weekEnd.toISOString()
          });
        }
        if (action === "poll-stats" && pocketbaseResult.stats) {
          return json(res, 200, pocketbaseResult.stats);
        }
        if (action === "feedback-list") {
          return json(res, 200, pocketbaseResult);
        }
      } catch (fallbackError) {
        console.warn("PocketBase public fallback is unavailable:", fallbackError.message);
      }
    }
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (isFirestoreQuotaError(error) && authenticatedUid
      && ["profile-get", "farm-read"].includes(action)) {
      try {
        if (action === "profile-get") {
          const cached = await readAccountSnapshot(authenticatedUid, "profile");
          if (cached) {
            const profile = cached.state.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
              ? cached.state
              : await verifyProfileDisplayName(cached.state);
            return json(res, 200, {
              profile: { ...profile, createdAt: undefined, updatedAt: undefined },
              readOnlyFallback: true
            });
          }
          if (pocketbaseStore.isConfigured()) {
            try {
              const pocketbaseProfile = await pocketbaseStore.getProfile(authenticatedUid);
              if (pocketbaseProfile) {
                const profile = await verifyProfileDisplayName(pocketbaseProfile);
                return json(res, 200, { profile, readOnlyFallback: true, source: "pocketbase" });
              }
            } catch (pocketbaseError) {
              console.warn("Could not read the PocketBase profile fallback:", pocketbaseError.message);
            }
          }
          return json(res, 503, {
            error: "Firestore đang hết hạn mức và chưa có bản sao hồ sơ khả dụng. Kiểm tra cấu hình PocketBase/Supabase hoặc chạy backfill khi dịch vụ nguồn hoạt động."
          });
        } else {
          const cached = await readAccountSnapshot(authenticatedUid, "farm");
          if (cached) {
            const farm = farmState(cached.state);
            return json(res, 200, {
              farm,
              shop: FARM_CATALOG.getFarmShopRotation(authenticatedUid, Date.now(), farm.shopPurchases),
              readOnlyFallback: true
            });
          }
          if (pocketbaseStore.isConfigured()) {
            try {
              const pocketbaseFarm = await pocketbaseStore.getFarm(authenticatedUid);
              if (pocketbaseFarm?.farm) {
                const farm = farmState(pocketbaseFarm.farm);
                return json(res, 200, {
                  farm,
                  shop: FARM_CATALOG.getFarmShopRotation(authenticatedUid, Date.now(), farm.shopPurchases),
                  readOnlyFallback: true,
                  source: "pocketbase"
                });
              }
            } catch (pocketbaseError) {
              console.warn("Could not read the PocketBase farm fallback:", pocketbaseError.message);
            }
          }
          return json(res, 503, {
            error: "Firestore đang hết hạn mức và chưa có bản sao nông trại khả dụng. Kiểm tra cấu hình PocketBase/Supabase hoặc chạy backfill khi dịch vụ nguồn hoạt động."
          });
        }
      } catch (fallbackError) {
        console.error("Could not read the Supabase account snapshot fallback:", fallbackError);
      }
    }
    if (isFirestoreQuotaError(error)) {
      if (["poll-vote", "feedback-submit"].includes(action)) {
        return json(res, 503, {
          error: "Firestore đang tạm hết hạn mức. Máy chủ chưa ghi nhận yêu cầu; ứng dụng sẽ thử lưu bình chọn hoặc góp ý trên thiết bị để đồng bộ lại sau."
        });
      }
      if (["shop-redeem", "pet-sell", "game-purchase", "farm-action"].includes(action)) {
        return json(res, 503, {
          error: "Firestore đang tạm hết hạn mức nên giao dịch chưa được máy chủ xác nhận. Vật phẩm và kim cương chưa thay đổi; hãy thử lại khi máy chủ hoạt động."
        });
      }
      return json(res, 503, { error: "Firestore đang tạm hết hạn mức nên máy chủ chưa xác nhận yêu cầu. Hãy thử lại khi máy chủ hoạt động." });
    }
    if (errorMessage.includes("FIREBASE_SERVICE_ACCOUNT")
      || errorMessage.includes("Service account")
      || errorMessage.includes("private_key")
      || errorMessage.includes("Không tải được Firebase Admin SDK")
      || errorMessage.includes("Firebase Admin credential")
      || errorMessage.includes("FIREBASE_PROJECT_ID")
      || errorMessage.includes("Firebase Admin đã khởi tạo")) {
      return json(res, 503, { error: errorMessage });
    }
    return json(res, 500, { error: "Không thể hoàn tất yêu cầu lúc này. Vui lòng thử lại sau." });
  }
}

handler.authenticate = async (req) => {
  const app = await firebase();
  const user = await authenticatedUser(req, app);
  return user ? { user, db: getFirestore(app) } : null;
};

module.exports = handler;
