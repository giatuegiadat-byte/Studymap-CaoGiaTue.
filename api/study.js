const crypto = require("node:crypto");
const FARM_CATALOG = require("../farm-catalog");
const { consumeAiRateLimit, consumeRateLimit, clientIp } = require("./rate-limit");
const { verifyAnswerProof } = require("./question-validation");
const { getWeeklyRankedEntries } = require("./_leaderboard-ranking");
const { firestoreRevision } = require("./_account-snapshot");
const pocketbaseStore = require("./pocketbase-store");
const { createFallbackDatabase } = require("./fallback-database");
const { claimDailyLoginReward, claimPetWelcomeReward } = require("./_login-rewards");
const {
  createPocketBaseDatabase,
  documentId,
  serverTimestamp
} = require("./pocketbase-database");
const {
  needsStudyProfileCompaction,
  normalizeStudyProfile
} = require("./_study-profile");
const { createSupabaseDatabase } = require("./supabase-database");
const {
  answerMilestoneBonus,
  answerClaimId,
  lessonStreakBonus
} = require("./reward-validation")
const {
  moderateUserText,
  ModerationUnavailableError,
  hasBlockedModerationText,
  hasDisallowedDisplayNameTerm
} = require("./content-moderation");
const {
  CHAT_DISABLED_MESSAGE,
  DISABLED_SOCIAL_ACTIONS
} = require("./_social");

let firebaseAdmin;
let firebaseAdminPromise;
let FieldValue;
let FieldPath;
let getAuth;
let getFirestore;
let getAdminFirestore;
let firestoreTransforms;

const FIREBASE_PROJECT_ID = "studymap-caogiatue-160413";
const POLL_SHARD_COUNT = 8;
const LEGACY_POLL_SHARD_COUNT = 32;
const POLL_SHARD_COMPACTION_VERSION = 1;
const DISPLAY_NAME_MODERATION_VERSION = 2;
const SAFE_DEFAULT_DISPLAY_NAME = "Học sinh StudyMap";
const GRADES = new Set(["6", "7", "8", "9"]);
const AVATARS = new Set(["default", "sunrise", "comet", "lotus", "phoenix"]);
const PETS = new Set([
  "", "cat", "dog", "rabbit", "dragon", "robot", "owl", "fox", "moon-cat", "season-pet", "top-dragon",
  "firefly", "koi", "red-panda", "cloud-rabbit", "crystal-fox", "star-deer", "moon-moth", "coral-otter"
]);
const BASIC_PETS = new Set(["cat", "dog", "rabbit", "dragon", "robot"]);
const FARM_ANIMAL_LIMIT = 10;
const FARM_GARDEN_PET_LIMIT = 10;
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
  { topSeed: "trinity-fruit", secondSeed: "giant-pinecone", thirdSeed: "grape", egg: "transcendent-egg", secondEgg: "mythical-egg" },
  { topSeed: "crimson-thorn", secondSeed: "sugar-apple", thirdSeed: "mango", egg: "divine-egg", secondEgg: "legendary-egg" },
  { topSeed: "great-pumpkin", secondSeed: "ember-lily", thirdSeed: "cacao", egg: "mythical-egg", secondEgg: "rare-egg" },
  { topSeed: "zebrazinkle", secondSeed: "beanstalk", thirdSeed: "pepper", egg: "legendary-egg", secondEgg: "uncommon-egg" },
  { topSeed: "cosmic-peach", secondSeed: "crystal-lotus", thirdSeed: "lotus", egg: "rare-egg", secondEgg: "common-egg" },
  { topSeed: "aurora-orchid", secondSeed: "moonberry", thirdSeed: "lavender", egg: "uncommon-egg", secondEgg: "transcendent-egg" },
  { topSeed: "thunder-melon", secondSeed: "sky-fern", thirdSeed: "yuzu", egg: "common-egg", secondEgg: "" },
  { topSeed: "nebula-berry", secondSeed: "aurora-berry", thirdSeed: "saffron-crocus", egg: "", secondEgg: "divine-egg" }
];
const WEEKLY_PET_DROP_CHANCES = new Map([[1, 100], [2, 70], [3, 40]]);
const WEEKLY_MYSTERY_PET_ROTATION = [
  ["owl", "firefly", "koi", "top-dragon"],
  ["fox", "red-panda", "cloud-rabbit", "top-dragon"],
  ["moon-cat", "crystal-fox", "star-deer", "top-dragon"],
  ["season-pet", "moon-moth", "coral-otter", "top-dragon"]
];
const WEEKLY_PET_RARITIES = new Map([
  ["owl", "mythical"],
  ["firefly", "uncommon"],
  ["koi", "rare"],
  ["top-dragon", "transcendent"],
  ["fox", "mythical"],
  ["red-panda", "rare"],
  ["cloud-rabbit", "uncommon"],
  ["moon-cat", "divine"],
  ["crystal-fox", "legendary"],
  ["star-deer", "mythical"],
  ["season-pet", "divine"],
  ["moon-moth", "rare"],
  ["coral-otter", "legendary"]
]);
const WEEKLY_PET_RARITY_WEIGHTS = new Map([
  ["common", 5000],
  ["uncommon", 3000],
  ["rare", 1300],
  ["legendary", 500],
  ["mythical", 150],
  ["divine", 50],
  ["prismatic", 18],
  ["transcendent", 2]
]);
const WEEKLY_MYSTERY_PETS = [...new Set(WEEKLY_MYSTERY_PET_ROTATION.flatMap((rotation) =>
  rotation
))];
const DAILY_REWARD_LIMITS = { answer: { gems: 1, points: 2 }, lesson: { gems: 5, points: 10, max: 3 } };
const DEFAULT_FARM = {
  plots: Array(6).fill(null),
  animals: [],
  seeds: { carrot: 3 },
  eggs: {},
  incubatingEgg: null,
  pets: [],
  equippedPets: [],
  petCooldowns: {},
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
      getAdminFirestore = firestoreModule.getFirestore;
      firestoreTransforms = {
        serverTimestamp: firestoreModule.FieldValue.serverTimestamp,
        documentId: firestoreModule.FieldPath.documentId
      };
      getFirestore = (app) => createFallbackDatabase(
        createPocketBaseDatabase(),
        getAdminFirestore(app),
        firestoreTransforms,
        createSupabaseDatabase()
      );
      FieldValue = { serverTimestamp };
      FieldPath = { documentId };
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

async function getWeeklyRewardPlan(db, week, randomInt = crypto.randomInt) {
  const planRef = db.collection("studyWeeklyRewardPlans").doc(week);
  const previousPlanRef = db.collection("studyWeeklyRewardPlans").doc(priorWeekKey(week));
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(planRef);
    if (snapshot.exists) {
      const saved = snapshot.data();
      if (!Number.isInteger(saved.rewardIndex) || !WEEKLY_REWARD_ROTATION[saved.rewardIndex]
        || !Number.isInteger(saved.petPoolIndex) || !WEEKLY_MYSTERY_PET_ROTATION[saved.petPoolIndex]) {
        throw new Error(`Kế hoạch quà tuần ${week} trên máy chủ không hợp lệ.`);
      }
      return {
        reward: WEEKLY_REWARD_ROTATION[saved.rewardIndex],
        petPool: WEEKLY_MYSTERY_PET_ROTATION[saved.petPoolIndex]
      };
    }

    const previousSnapshot = await transaction.get(previousPlanRef);
    const previousPlan = previousSnapshot.exists ? previousSnapshot.data() : {};
    if (previousSnapshot.exists
      && (!Number.isInteger(previousPlan.rewardIndex) || !WEEKLY_REWARD_ROTATION[previousPlan.rewardIndex]
        || !Number.isInteger(previousPlan.petPoolIndex) || !WEEKLY_MYSTERY_PET_ROTATION[previousPlan.petPoolIndex])) {
      throw new Error(`Kế hoạch quà tuần ${priorWeekKey(week)} trên máy chủ không hợp lệ.`);
    }
    const rewardOptions = WEEKLY_REWARD_ROTATION
      .map((_, index) => index)
      .filter((index) => !previousSnapshot.exists || index !== previousPlan.rewardIndex);
    const petPoolOptions = WEEKLY_MYSTERY_PET_ROTATION
      .map((_, index) => index)
      .filter((index) => !previousSnapshot.exists || index !== previousPlan.petPoolIndex);
    const rewardChoice = randomInt(rewardOptions.length);
    const petPoolChoice = randomInt(petPoolOptions.length);
    if (!Number.isInteger(rewardChoice) || rewardChoice < 0 || rewardChoice >= rewardOptions.length
      || !Number.isInteger(petPoolChoice) || petPoolChoice < 0 || petPoolChoice >= petPoolOptions.length) {
      throw new Error("Không tạo được kế hoạch quà tuần hợp lệ.");
    }
    const rewardIndex = rewardOptions[rewardChoice];
    const petPoolIndex = petPoolOptions[petPoolChoice];
    transaction.create(planRef, {
      week,
      rewardIndex,
      petPoolIndex,
      createdAt: FieldValue?.serverTimestamp?.() || new Date()
    });
    return {
      reward: WEEKLY_REWARD_ROTATION[rewardIndex],
      petPool: WEEKLY_MYSTERY_PET_ROTATION[petPoolIndex]
    };
  });
}

function weeklyPetDropChanceForRank(rank) {
  return WEEKLY_PET_DROP_CHANCES.get(rank) || 0;
}

function weeklyRewardForRank(key, rank, rewardPlan) {
  if (![1, 2, 3].includes(rank)) return null;
  const reward = rewardPlan?.reward || weeklyRewardFor(key);
  return {
    seed: rank === 1 ? reward.topSeed : rank === 2 ? reward.secondSeed : reward.thirdSeed,
    egg: rank === 1 ? reward.egg : rank === 2 ? reward.secondEgg : ""
  };
}

function weeklyMysteryPetCandidates(key, rank, topPetAvailable, rewardPlan) {
  if (!WEEKLY_PET_DROP_CHANCES.has(rank)) return [];
  const weekNumber = Math.floor(Date.parse(`${key}T00:00:00.000Z`) / (7 * 24 * 60 * 60 * 1000));
  const index = ((weekNumber % WEEKLY_MYSTERY_PET_ROTATION.length) + WEEKLY_MYSTERY_PET_ROTATION.length)
    % WEEKLY_MYSTERY_PET_ROTATION.length;
  return (rewardPlan?.petPool || WEEKLY_MYSTERY_PET_ROTATION[index])
    .filter((petId) => petId !== "top-dragon" || (rank === 1 && topPetAvailable))
    .map((petId) => [petId, WEEKLY_PET_RARITY_WEIGHTS.get(WEEKLY_PET_RARITIES.get(petId)) || 0])
    .filter(([, weight]) => weight > 0);
}

function selectWeeklyMysteryPet(candidates, randomInt = crypto.randomInt) {
  const totalWeight = candidates.reduce((total, [, weight]) => total + weight, 0);
  if (totalWeight <= 0) return "";
  let roll = randomInt(totalWeight);
  for (const [petId, weight] of candidates) {
    if (roll < weight) return petId;
    roll -= weight;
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

function weeklyRewardGrade(scope, leaderboardScope, entry, fallbackGrade) {
  if (scope !== "all" && GRADES.has(String(leaderboardScope))) return String(leaderboardScope);
  const entryGrade = String(entry?.data()?.grade || "");
  return GRADES.has(entryGrade) ? entryGrade : fallbackGrade;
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
    db.collection("studyLeaderboards").doc(profile.grade).collection("entries").doc(uid).set(row),
    db.collection("studyLeaderboards").doc("all").collection("entries").doc(uid).set(row)
  ]);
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
    petSelectionRewardEligible: true,
    frame: "",
    ownedFrames: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  };
}

function farmState(value) {
  if (!value || typeof value !== "object") value = DEFAULT_FARM;
  const timestamp = (item) => Number.isFinite(Number(item)) ? Number(item) : 0;
  const boundedCount = (item, maximum) => Math.max(0, Math.min(maximum, Math.floor(Number(item) || 0)));
  const legacySeeds = value.seeds && typeof value.seeds === "object" ? value.seeds : {};
  const seeds = Object.fromEntries(FARM_CATALOG.seeds.map((seed) => [
    seed.id,
    Math.max(0, Math.min(99, Math.floor(Number(legacySeeds[seed.id]) || 0)))
  ]));
  seeds.carrot = Math.min(99, seeds.carrot + Math.max(0, Math.floor(Number(legacySeeds.common) || 0)));
  seeds["dragon-fruit"] = Math.min(99, seeds["dragon-fruit"] + Math.max(0, Math.floor(Number(legacySeeds.rare) || 0)));
  const pets = Array.isArray(value.pets) ? value.pets
    .filter((pet) => pet && typeof pet.instanceId === "string" && PETS_BY_ID.has(pet.kind))
    .slice(0, 100)
    .map((pet) => ({
      instanceId: pet.instanceId.slice(0, 100),
      kind: pet.kind,
      age: boundedCount(pet.age, 1_000_000),
      happiness: boundedCount(pet.happiness, 100),
      experience: boundedCount(pet.experience, 1_000_000_000),
      hunger: boundedCount(pet.hunger ?? 100, 100),
      lastFedAt: timestamp(pet.lastFedAt),
      experienceRemainder: Math.max(0, Math.min(0.999999, Number(pet.experienceRemainder) || 0))
    })) : [];
  const petIds = new Set(pets.map((pet) => pet.instanceId));
  const gardenPetIds = Array.isArray(value.gardenPetIds)
    ? [...new Set(value.gardenPetIds.filter((id) => typeof id === "string" && petIds.has(id)))]
      .slice(0, FARM_GARDEN_PET_LIMIT)
    : pets.slice(0, FARM_GARDEN_PET_LIMIT).map((pet) => pet.instanceId);
  const eggs = Object.fromEntries(FARM_CATALOG.eggs.map((egg) => [
    egg.id,
    Math.max(0, Math.min(20, Math.floor(Number(value.eggs?.[egg.id]) || 0)))
  ]));
  const normalizedEgg = FARM_CATALOG.normalizeIncubatingEgg(value.incubatingEgg);
  const incubatingEgg = normalizedEgg ? {
    instanceId: normalizedEgg.instanceId.slice(0, 100),
    eggId: normalizedEgg.eggId,
    eggIds: normalizedEgg.eggIds.slice(0, 3),
    pets: normalizedEgg.pets.map((pet) => ({
      instanceId: pet.instanceId.slice(0, 100),
      petId: pet.petId,
      eggId: pet.eggId
    })),
    startedAt: timestamp(normalizedEgg.startedAt),
    hatchAt: timestamp(normalizedEgg.hatchAt),
    hatchDurationMs: timestamp(normalizedEgg.hatchDurationMs)
  } : null;
  const plots = Array.from({ length: 6 }, (_, index) => {
    const crop = value.plots?.[index];
    if (!crop) return null;
    const seedId = SEEDS_BY_ID.has(crop.seedId) ? crop.seedId
      : crop.kind === "rare" ? "dragon-fruit" : crop.kind === "common" ? "carrot" : "";
    if (!seedId) return null;
    const seed = SEEDS_BY_ID.get(seedId);
    const harvestCount = Math.max(0, Math.floor(Number(crop.harvestCount) || 0));
    if (seed.harvest !== "multiple" && harvestCount >= seed.harvestLimit) return null;
    const recoveringAfterCycle = seed.harvest === "multiple" && harvestCount >= seed.harvestLimit;
    const cropGrowMs = Number(crop.growMs);
    return {
      seedId,
      kind: crop.kind === "rare" ? "rare" : "common",
      plantedAt: timestamp(recoveringAfterCycle ? crop.lastHarvestAt || crop.plantedAt : crop.plantedAt),
      wateredAt: timestamp(crop.wateredAt),
      lastSeedAt: timestamp(crop.lastSeedAt || crop.plantedAt),
      harvestCount: recoveringAfterCycle ? 0 : Math.min(seed.harvestLimit, harvestCount),
      ...((recoveringAfterCycle || cropGrowMs >= seed.regrowMs)
        ? { growMs: seed.regrowMs }
        : {}),
      ...(Number.isFinite(Number(crop.lastHarvestAt)) ? { lastHarvestAt: timestamp(crop.lastHarvestAt) } : {})
    };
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
    plots,
    animals: Array.isArray(value.animals) ? value.animals
      .filter((animal) => animal && typeof animal.id === "string" && Object.hasOwn(ANIMAL_TYPES, animal.kind))
      .slice(0, FARM_ANIMAL_LIMIT)
      .map((animal) => ({
        id: animal.id.slice(0, 100),
        kind: animal.kind,
        bornAt: timestamp(animal.bornAt),
        lastCollectedAt: timestamp(animal.lastCollectedAt),
        lastBreedAt: timestamp(animal.lastBreedAt || animal.bornAt),
        happiness: boundedCount(animal.happiness, 5),
        lastCareAt: timestamp(animal.lastCareAt)
      })) : [],
    seeds,
    eggs,
    incubatingEgg,
    pets,
    gardenPetIds,
    petFood: boundedCount(value.petFood, 999),
    petCooldowns: Object.fromEntries(pets
      .map((pet) => [pet.instanceId, timestamp(value.petCooldowns?.[pet.instanceId])])
      .filter(([, readyAt]) => readyAt > 0)),
    equippedPets: Array.isArray(value.equippedPets)
      ? [...new Set(value.equippedPets.filter((id) => petIds.has(id)))].slice(0, 3) : [],
    produce,
    shopPurchases,
    weather: typeof value.weather === "string" ? value.weather.slice(0, 30) : DEFAULT_FARM.weather,
    weatherAt: timestamp(value.weatherAt),
    version: 3,
    starterAnimalGranted: value.starterAnimalGranted === true
  };
}

function currentGemBalance(value) {
  return Math.max(0, Math.min(1_000_000_000, Math.floor(Number(value) || 0)));
}

function setStudyProfile(transaction, reference, profile) {
  transaction.set(reference, normalizeStudyProfile(profile));
}

function petCopyCount(profile, pet, ownedRecord) {
  const profileCopies = Number(profile.petCopies?.[pet]);
  const recordCopies = Number(ownedRecord?.copies);
  const savedCopies = Math.max(
    Number.isSafeInteger(profileCopies) && profileCopies > 0 ? profileCopies : 0,
    Number.isSafeInteger(recordCopies) && recordCopies > 0 ? recordCopies : 0
  );
  if (savedCopies > 0) return savedCopies;
  return (profile.owned || []).includes(pet) ? 1 : 0;
}

function patchStudyProfile(transaction, reference, current, patch) {
  setStudyProfile(transaction, reference, { ...current, ...patch });
}

async function grantWeeklyReward(db, {
  uid,
  grade,
  scope = "grade",
  rank,
  week,
  rewardPlan,
  profile,
  rankReward,
  points,
  serverTimestamp,
  randomInt = crypto.randomInt
}) {
  if (![1, 2, 3].includes(rank)) {
    return { error: "Chỉ người thuộc Top 1–3 mới được nhận quà tuần." };
  }
  const normalizedGrade = String(grade);
  if (typeof uid !== "string" || uid.length === 0 || uid.length > 128 || !GRADES.has(normalizedGrade)
    || (scope !== "all" && scope !== "grade" && scope !== normalizedGrade)
    || !Number.isFinite(Number(points)) || Number(points) < 0) {
    return { error: "Thông tin nhận quà tuần không hợp lệ." };
  }
  const expectedReward = weeklyRewardForRank(week, rank, rewardPlan);
  if (!rankReward || rankReward.seed !== expectedReward?.seed || rankReward.egg !== expectedReward?.egg) {
    return { error: "Phần thưởng tuần không khớp với thứ hạng." };
  }
  if (!FARM_CATALOG.seeds.some((seed) => seed.id === expectedReward.seed)
    || (expectedReward.egg && !FARM_CATALOG.eggs.some((egg) => egg.id === expectedReward.egg))) {
    return { error: "Danh mục vật phẩm thưởng tuần không hợp lệ." };
  }
  const leaderboardScope = scope === "all" ? "all" : normalizedGrade;
  const claimScope = leaderboardScope;
  const claimRef = db.collection("studyWeeklySeedClaims").doc(`${week}_${claimScope}_${uid}`);
  const farmRef = db.collection("studyFarms").doc(uid);
  const profileRef = db.collection("studyProfiles").doc(uid);
  const petOwnedRefs = WEEKLY_MYSTERY_PETS.map((petId) => db.collection("studyOwnedItems").doc(`${uid}_${petId}`));
  const topPetReward = LIMITED_REWARDS["top-dragon"];
  const topPetSeasonRef = db.collection("studyLimitedRewards").doc(`${topPetReward.season}_top-dragon`);

  return db.runTransaction(async (transaction) => {
    const [farmSnapshot, currentProfile, existingClaim, topPetSeason, ...currentPetOwned] = await Promise.all([
      transaction.get(farmRef), transaction.get(profileRef), transaction.get(claimRef),
      transaction.get(topPetSeasonRef), ...petOwnedRefs.map((ref) => transaction.get(ref))
    ]);
    if (existingClaim.exists) return { error: "Phần thưởng tuần này đã được nhận rồi." };
    const state = farmState(farmSnapshot.exists ? farmSnapshot.data() : null);
    const seedType = rankReward.seed;
    if (state.seeds[seedType] >= 99) return { error: "Túi hạt giống tương ứng đã đầy. Hãy gieo bớt rồi nhận quà nhé." };
    const eggType = rankReward.egg;
    if (eggType && (Number(state.eggs[eggType]) || 0) >= 20) {
      return { error: "Kho trứng đã đầy. Hãy ấp một quả trước khi nhận quà nhé." };
    }
    state.seeds[seedType] += 1;
    const eggAwarded = Boolean(eggType);
    if (eggAwarded) {
      state.eggs[eggType] = (Number(state.eggs[eggType]) || 0) + 1;
    }
    let updatedProfile = normalizeStudyProfile(currentProfile.exists ? currentProfile.data() : profile);
    let rainbowUnlocked = false;
    const currentTopPetAvailable = (Number(topPetSeason.data()?.claimed) || 0) < topPetReward.maximum;
    const petChancePercent = weeklyPetDropChanceForRank(rank);
    const petCandidates = weeklyMysteryPetCandidates(
      week,
      rank,
      currentTopPetAvailable,
      rewardPlan
    );
    const petRollAttempted = petCandidates.length > 0;
    const petGranted = petRollAttempted && randomInt(100) < petChancePercent;
    const mysteryPetId = petGranted ? selectWeeklyMysteryPet(petCandidates, randomInt) : "";
    if (petGranted) {
      const petOwnedIndex = WEEKLY_MYSTERY_PETS.indexOf(mysteryPetId);
      const existingPetRecord = currentPetOwned[petOwnedIndex];
      const existingCopies = petCopyCount(updatedProfile, mysteryPetId, existingPetRecord?.data());
      const petCopies = { ...(updatedProfile.petCopies || {}), [mysteryPetId]: existingCopies + 1 };
      updatedProfile = {
        ...updatedProfile,
        owned: [...new Set([...(updatedProfile.owned || ["default"]), mysteryPetId])],
        petCopies
      };
      const petOwnedRef = petOwnedRefs[petOwnedIndex];
      const petRecord = {
        uid,
        itemId: mysteryPetId,
        copies: existingCopies + 1,
        ...(mysteryPetId === "top-dragon" ? { season: topPetReward.season } : {}),
        createdAt: serverTimestamp()
      };
      if (existingPetRecord?.exists) transaction.set(petOwnedRef, petRecord, { merge: true });
      else transaction.create(petOwnedRef, petRecord);
      if (mysteryPetId === "top-dragon") {
        transaction.set(topPetSeasonRef, {
          claimed: (Number(topPetSeason.data()?.claimed) || 0) + 1,
          maximum: topPetReward.maximum,
          season: topPetReward.season
        });
      }
    }
    if (rank === 1) {
      const previousTwoWeeks = [priorWeekKey(week), priorWeekKey(priorWeekKey(week))];
      const previousTopEntries = await Promise.all(previousTwoWeeks.map((previousWeek) =>
        getWeeklyRankedEntries(
          db.collection("studyWeeklyLeaderboards").doc(`${previousWeek}_${leaderboardScope}`).collection("entries"),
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
    if (petGranted || rainbowUnlocked) setStudyProfile(transaction, profileRef, updatedProfile);
    transaction.set(farmRef, state);
    transaction.create(claimRef, {
      uid,
      grade: normalizedGrade,
      scope: leaderboardScope,
      rank,
      award: seedType,
      egg: eggType,
      petAwarded: petGranted,
      petAwardId: mysteryPetId,
      petChancePercent,
      petRollAttempted,
      eggAwarded,
      premiumEggAwarded: eggType === "transcendent-egg",
      rainbowUnlocked,
      week,
      points: Number(points),
      createdAt: serverTimestamp()
    });
    return {
      farm: state,
      profile: updatedProfile,
      rainbowUnlocked,
      petGranted,
      petAwardId: mysteryPetId,
      petChancePercent,
      petRollAttempted,
      eggAwarded,
      premiumEggAwarded: eggType === "transcendent-egg"
    };
  });
}

async function saveResourceHearts(db, uid, hearts, updatedAt) {
  const resources = { hearts, updatedAt };
  await db.collection("studyResources").doc(uid).set(resources);
  return resources;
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
  const weather = Object.keys(FARM_CATALOG.weather || {}).filter((item) => item !== state.weather);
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
      return json(res, 200, {
        enabled: false,
        healthy: false,
        primaryReady: false,
        storeReady: false,
        storeStage: null,
        storeStatus: 0
      });
    }
    try {
      await pocketbaseStore.checkHealth();
      let storeReady = false;
      let storeStage = null;
      let storeStatus = 0;
      let storeDiagnostic = "";
      try {
        await pocketbaseStore.checkStore();
        storeReady = true;
      } catch (error) {
        storeStage = error?.storeStage || "unknown";
        storeStatus = Number(error?.status) || 0;
        storeDiagnostic = ["write", "verify"].includes(storeStage) && typeof error?.storeError === "string"
          ? error.storeError.slice(0, 240)
          : "";
        console.warn("PocketBase health check passed but its document store is unavailable:", {
          stage: storeStage,
          status: storeStatus,
          message: storeDiagnostic || error.message
        });
      }
      return json(res, 200, {
        enabled: pocketbaseStore.isPrimaryReady() && storeReady,
        healthy: true,
        primaryReady: pocketbaseStore.isPrimaryReady() && storeReady,
        storeReady,
        storeStage,
        storeStatus,
        ...(storeDiagnostic ? { storeDiagnostic } : {})
      });
    } catch (error) {
      console.warn("PocketBase is configured but its health check failed:", error.message);
      return json(res, 200, {
        enabled: false,
        healthy: false,
        primaryReady: false,
        storeReady: false,
        storeStage: "health",
        storeStatus: 0
      });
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
  let authenticatedUid = null;
  let app;
  try {
    app = await firebase();
    const db = getFirestore(app);
    const user = publicActions.has(action) ? null : await authenticatedUser(req, app);
    if (!publicActions.has(action) && !user) {
      return json(res, 401, { error: "Hãy đăng nhập Google hoặc bắt đầu phiên bình chọn khách." });
    }
    const uid = user?.uid;
    authenticatedUid = uid || null;

    if (typeof action === "string" && action.startsWith("pocketbase-")) {
      const result = await handlePocketBaseAction(action, req.body, uid, db);
      return json(res, 200, result);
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
      const publicFeedback = firebaseFeedback;
      return json(res, 200, {
        feedback: publicFeedback.map(({ text, displayName, createdAt }) => ({
          text, displayName, createdAt
        }))
      });
    }

    if (action === "resources-get") {
      const snapshot = await db.collection("studyResources").doc(uid).get();
      return json(res, 200, { resources: snapshot.exists ? snapshot.data() : null });
    }

    if (action === "resources-save") {
      const hearts = Number(req.body.hearts);
      if (!Number.isInteger(hearts) || hearts < 0 || hearts > 5) {
        return json(res, 400, { error: "Số tim phải là số nguyên từ 0 đến 5." });
      }
      await saveResourceHearts(db, uid, hearts, FieldValue.serverTimestamp());
      return json(res, 200, { resources: { hearts } });
    }

    const profileRef = db.collection("studyProfiles").doc(uid);
    const profileRequiredActions = new Set([
      "profile-get",
      "profile-update",
      "claim-login-reward",
      "claim-pet-welcome-reward",
      "weekly-reward-status",
      "claim-weekly-reward"
    ]);
    const profileSnapshot = profileRequiredActions.has(action) ? await profileRef.get() : null;
    const storedProfile = profileSnapshot?.exists
      ? profileSnapshot.data()
      : defaultProfile(uid, user.name, req.body.grade, req.body.legacyGems);
    const profile = normalizeStudyProfile(storedProfile);
    const profileNeedsCompaction = Boolean(profileSnapshot?.exists
      && needsStudyProfileCompaction(storedProfile));

    if (action === "profile-get") {
      let verifiedProfile = profile.displayNameModerationVersion === DISPLAY_NAME_MODERATION_VERSION
        ? profile
        : await verifyProfileDisplayName(profile);
      const needsProfileUpgrade = !profileSnapshot.exists
        || profile.displayNameModerationVersion !== DISPLAY_NAME_MODERATION_VERSION;
      if (profile.petSelectionRewardEligible === undefined) {
        verifiedProfile = profile.pet
          ? {
            ...verifiedProfile,
            petSelectionRewardClaimed: true,
            petSelectionRewardEligible: false
          }
          : { ...verifiedProfile, petSelectionRewardEligible: true };
      }
      if (needsProfileUpgrade
        || profileNeedsCompaction
        || verifiedProfile.petSelectionRewardClaimed !== profile.petSelectionRewardClaimed
        || verifiedProfile.petSelectionRewardEligible !== profile.petSelectionRewardEligible) {
        await profileRef.set(normalizeStudyProfile(verifiedProfile));
        await updateLeaderboard(db, uid, verifiedProfile);
      }
      return json(res, 200, { profile: { ...verifiedProfile, createdAt: undefined, updatedAt: undefined } });
    }

    if (action === "claim-login-reward") {
      const day = dateKey();
      const result = await claimDailyLoginReward(
        db,
        uid,
        profileRef,
        profile,
        day,
        FieldValue.serverTimestamp
      );
      return json(res, 200, { ...result, day });
    }

    if (action === "claim-pet-welcome-reward") {
      const result = await claimPetWelcomeReward(
        db,
        uid,
        profileRef,
        profile,
        FieldValue.serverTimestamp
      );
      return json(res, 200, result);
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
      const updateResult = await db.runTransaction(async (transaction) => {
        const currentSnapshot = await transaction.get(profileRef);
        const current = normalizeStudyProfile(currentSnapshot.exists ? currentSnapshot.data() : storedProfile);
        if (!(current.owned || ["default"]).includes(avatar)
          || (pet && !BASIC_PETS.has(pet) && !(current.owned || []).includes(pet))) {
          return { error: "Bạn chưa mở khóa vật phẩm này." };
        }
        const updated = {
          ...current,
          displayName,
          displayNameModerationVersion: DISPLAY_NAME_MODERATION_VERSION,
          grade,
          avatar,
          pet,
          updatedAt: FieldValue.serverTimestamp()
        };
        transaction.set(profileRef, normalizeStudyProfile(updated));
        return { profile: updated };
      });
      if (updateResult.error) return json(res, 403, { error: updateResult.error });
      const updated = updateResult.profile;
      await updateLeaderboard(db, uid, updated);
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
      if (!GRADES.has(String(verifiedAnswer.grade))) {
        return json(res, 422, { error: "Không xác định được khối học của câu hỏi đã xác minh." });
      }
      const studyGrade = String(verifiedAnswer.grade);
      const attemptId = req.body.attemptId;
      if (typeof attemptId !== "string" || !/^[A-Za-z0-9_-]{16,80}$/.test(attemptId)) {
        return json(res, 400, { error: "Mã lượt trả lời không hợp lệ. Hãy tải lại trang và thử lại." });
      }
      const claimId = answerClaimId(uid, day, verifiedAnswer.questionId, attemptId);
      const claimRef = db.collection("studyRewardClaims").doc(`${uid}_${day}_${claimId}`);
      const lessonClaimRef = db.collection("studyRewardClaims").doc(`${uid}_lesson_${day}`);
      const petFoodClaimRef = db.collection("studyPetFoodClaims").doc(
        `${uid}_${day}_${crypto.createHash("sha256").update(verifiedAnswer.questionId).digest("hex")}`
      );
      const usageRef = db.collection("studyRewardUsage").doc(`${uid}_${day}`);
      const previousUsageRef = db.collection("studyRewardUsage").doc(`${uid}_${previousDateKey(day)}`);
      const farmRef = db.collection("studyFarms").doc(uid);
      const result = await db.runTransaction(async (transaction) => {
        const [claim, lessonClaim, petFoodClaim, usage, current, farmSnapshot, previousUsage] = await Promise.all([
          transaction.get(claimRef),
          transaction.get(lessonClaimRef),
          transaction.get(petFoodClaimRef),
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
        const source = normalizeStudyProfile(current.exists ? current.data() : profile);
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
        const weeklyGradeRef = db.collection("studyWeeklyLeaderboards").doc(`${week}_${studyGrade}`)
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
        const updatedFarm = farmState(farmSnapshot.exists ? farmSnapshot.data() : null);
        FARM_CATALOG.advancePetHunger(updatedFarm, Date.now());
        const foodGranted = !petFoodClaim.exists && updatedFarm.petFood < 999;
        if (foodGranted) updatedFarm.petFood += 1;
        let seedGranted = false;
        if (earnsDailyStudyReward) {
          seedGranted = updatedFarm.seeds.carrot < 99;
          if (seedGranted) updatedFarm.seeds.carrot += 1;
        }
        setStudyProfile(transaction, profileRef, updated);
        transaction.set(farmRef, updatedFarm);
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
          grade: studyGrade,
          createdAt: FieldValue.serverTimestamp()
        });
        if (!petFoodClaim.exists) {
          transaction.create(petFoodClaimRef, {
            uid,
            day,
            questionId: verifiedAnswer.questionId,
            createdAt: FieldValue.serverTimestamp()
          });
        }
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
          grade: studyGrade,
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
          foodGranted,
          petFood: updatedFarm.petFood,
          answerCount,
          lessonStreak: earnsDailyStudyReward ? lessonStreak : null,
          lessonRewardClaimed: earnsDailyStudyReward
        };
      });
      if (!result.duplicate) {
        await updateLeaderboard(db, uid, result.profile);
      }
      return json(res, 200, {
        claimed: !result.duplicate,
        capped: false,
        gems: Math.max(0, Number(result.profile.gems) || 0),
        points: Math.max(0, Number(result.profile.points) || 0),
        answerCount: Number.isInteger(result.answerCount) ? result.answerCount : null,
        lessonStreak: result.lessonStreak,
        lessonRewardClaimed: Boolean(result.lessonRewardClaimed),
        farmSeeds: result.farm ? result.farm.seeds : null,
        petFood: Number.isInteger(result.petFood) ? result.petFood : null,
        foodGranted: Boolean(result.foodGranted),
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
        const data = normalizeStudyProfile(current.exists ? current.data() : profile);
        if (owned.exists) return { error: "Bạn đã sở hữu vật phẩm này.", profile: data };
        if ((Number(data.gems) || 0) < item.cost) return { error: "Chưa đủ kim cương.", profile: data };
        const updated = {
          ...data,
          gems: data.gems - item.cost,
          owned: [...new Set([...(data.owned || ["default"]), item.value])],
          ...(item.kind === "pet"
            ? { petCopies: { ...(data.petCopies || {}), [item.value]: Math.max(1, petCopyCount(data, item.value, owned.data())) } }
            : {})
        };
        setStudyProfile(transaction, profileRef, updated);
        transaction.create(ownedRef, {
          uid,
          itemId,
          ...(item.kind === "pet" ? { copies: 1 } : {}),
          createdAt: FieldValue.serverTimestamp()
        });
        return { profile: updated };
      });
      if (result.error) return json(res, 409, { error: result.error, gems: result.profile.gems });

      return json(res, 200, { profile: { gems: result.profile.gems, owned: result.profile.owned, petCopies: result.profile.petCopies } });
    }

    if (action === "game-purchase") {
      const type = String(req.body.type || "");
      const cost = GAME_PURCHASES[type];
      if (!cost || Number(req.body.cost) !== cost) return json(res, 400, { error: "Vật phẩm cửa hàng không hợp lệ." });
      const result = await db.runTransaction(async (transaction) => {
        const current = await transaction.get(profileRef);
        const data = normalizeStudyProfile(current.exists ? current.data() : profile);
        if ((Number(data.gems) || 0) < cost) return { error: "Chưa đủ kim cương.", profile: data };
        const updated = { ...data, gems: Number(data.gems) - cost, updatedAt: FieldValue.serverTimestamp() };
        setStudyProfile(transaction, profileRef, updated);
        return { profile: updated };
      });
      if (result.error) return json(res, 409, { error: result.error, gems: result.profile.gems });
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
        const data = normalizeStudyProfile(current.exists ? current.data() : profile);
        const seasonData = season.exists ? season.data() : { claimed: 0 };
        const requiredPoints = 500;
        if ((Number(data.points) || 0) < requiredPoints) return { error: `Cần đạt ${requiredPoints} điểm học tập để nhận.` };
        if (owned.exists) return { error: "Tài khoản đã nhận phần thưởng này rồi." };
        if ((Number(seasonData.claimed) || 0) >= reward.maximum) return { error: "Phần quà giới hạn của mùa này đã hết." };
        const updated = { ...data, owned: [...new Set([...(data.owned || ["default"]), reward.value])] };
        setStudyProfile(transaction, profileRef, updated);
        transaction.set(seasonRef, { claimed: (Number(seasonData.claimed) || 0) + 1, maximum: reward.maximum, season: reward.season });
        transaction.create(ownedRef, { uid, itemId, season: reward.season, createdAt: FieldValue.serverTimestamp() });
        return { profile: updated, claimed: seasonData.claimed + 1 };
      });
      if (result.error) return json(res, 409, { error: result.error });
      return json(res, 200, { owned: result.profile.owned, claimed: result.claimed, maximum: reward.maximum });
    }

    if (action === "weekly-reward-status" || action === "claim-weekly-reward") {
      const requestedWeek = req.body.week || priorWeekKey(weekKey());
      if (!validWeekKey(requestedWeek)) return json(res, 400, { error: "Tuần nhận quà không hợp lệ hoặc chưa kết thúc." });
      if (requestedWeek !== priorWeekKey(weekKey())) {
        return json(res, 400, { error: "Chỉ có thể xem và nhận quà của tuần vừa kết thúc." });
      }
      const grade = profile.grade;
      const requestedScope = req.body.scope === "all" ? "all" : "grade";
      const requestedGrade = req.body.grade === undefined ? grade : String(req.body.grade);
      if (requestedScope === "grade" && !GRADES.has(requestedGrade)) {
        return json(res, 400, { error: "Khối học không hợp lệ." });
      }
      const scopes = [
        ...[...GRADES].map((boardGrade) => ({
          scope: "grade",
          leaderboardScope: boardGrade,
          claimScope: boardGrade
        })),
        { scope: "all", leaderboardScope: "all", claimScope: "all" }
      ];
      const topPetReward = LIMITED_REWARDS["top-dragon"];
      const rewardPlan = await getWeeklyRewardPlan(db, requestedWeek);
      const topPetSeasonRef = db.collection("studyLimitedRewards").doc(`${topPetReward.season}_top-dragon`);
      const farmRef = db.collection("studyFarms").doc(uid);
      if (action === "weekly-reward-status") {
        const [rankedScopes, claimSnapshots, topPetSeason, farmSnapshot] = await Promise.all([
          Promise.all(scopes.map(({ leaderboardScope }) =>
            getWeeklyRankedEntries(
              db.collection("studyWeeklyLeaderboards").doc(`${requestedWeek}_${leaderboardScope}`).collection("entries"),
              3
            )
          )),
          Promise.all(scopes.map(({ claimScope }) =>
            db.collection("studyWeeklySeedClaims").doc(`${requestedWeek}_${claimScope}_${uid}`).get()
          )),
          topPetSeasonRef.get(),
          farmRef.get()
        ]);
        const topPetAvailable = (Number(topPetSeason.data()?.claimed) || 0) < topPetReward.maximum;
        const farmStateForClaim = farmState(farmSnapshot.exists ? farmSnapshot.data() : null);
        const awards = scopes.map(({ scope, leaderboardScope }, index) => {
          const ranked = rankedScopes[index];
          const claimSnapshot = claimSnapshots[index];
          const rank = ranked.docs.findIndex((entry) => entry.id === uid) + 1;
          const rankEntry = rank ? ranked.docs[rank - 1] : null;
          const rankReward = weeklyRewardForRank(requestedWeek, rank, rewardPlan);
          const claimedReward = claimSnapshot.exists ? claimSnapshot.data() : {};
          const statusRank = claimSnapshot.exists ? Number(claimedReward.rank) || rank : rank;
          const statusPoints = claimSnapshot.exists
            ? Number(claimedReward.points) || 0
            : ranked.docs[rank - 1]?.data()?.points || 0;
          const petCandidates = weeklyMysteryPetCandidates(requestedWeek, rank, topPetAvailable, rewardPlan);
          const blockedReason = !claimSnapshot.exists && rankReward
            ? farmStateForClaim.seeds[rankReward.seed] >= 99
              ? "Túi hạt giống tương ứng đã đầy. Hãy gieo bớt rồi nhận quà nhé."
              : rankReward.egg && (Number(farmStateForClaim.eggs[rankReward.egg]) || 0) >= 20
                ? "Kho trứng đã đầy. Hãy ấp một quả trước khi nhận quà nhé."
                : ""
            : "";
          return {
            scope,
            week: requestedWeek,
            rank: statusRank || null,
            award: claimSnapshot.exists ? claimedReward.award : rankReward?.seed || "",
            egg: claimSnapshot.exists ? claimedReward.egg || "" : rankReward?.egg || "",
            claimed: claimSnapshot.exists,
            petAwarded: Boolean(claimedReward.petAwarded),
            petOwned: Boolean(claimedReward.petAwarded),
            petAwardId: claimedReward.petAwardId || "",
            petChancePercent: claimSnapshot.exists
              ? Number(claimedReward.petChancePercent) || weeklyPetDropChanceForRank(statusRank)
              : weeklyPetDropChanceForRank(rank),
            petRollAttempted: Boolean(claimedReward.petRollAttempted),
            rainbowUnlocked: Boolean(claimedReward.rainbowUnlocked),
            petAvailable: !claimSnapshot.exists && petCandidates.length > 0,
            eggAwarded: Boolean(claimedReward.eggAwarded ?? claimedReward.premiumEggAwarded),
            premiumEggAwarded: Boolean(claimedReward.premiumEggAwarded),
            points: statusPoints,
            grade: claimSnapshot.exists
              ? claimedReward.grade || weeklyRewardGrade(scope, leaderboardScope, rankEntry, grade)
              : weeklyRewardGrade(scope, leaderboardScope, rankEntry, grade),
            canClaim: Boolean(rankReward) && !claimSnapshot.exists && !blockedReason,
            blockedReason
          };
        });
        return json(res, 200, { week: requestedWeek, grade, awards });
      }

      const leaderboardScope = requestedScope === "all" ? "all" : requestedGrade;
      const claimScope = leaderboardScope;
      const entriesRef = db.collection("studyWeeklyLeaderboards").doc(`${requestedWeek}_${leaderboardScope}`).collection("entries");
      const ranked = await getWeeklyRankedEntries(entriesRef, 3);
      const rank = ranked.docs.findIndex((entry) => entry.id === uid) + 1;
      const claimRef = db.collection("studyWeeklySeedClaims").doc(`${requestedWeek}_${claimScope}_${uid}`);
      const claimSnapshot = await claimRef.get();
      const rankReward = weeklyRewardForRank(requestedWeek, rank, rewardPlan);
      const award = rankReward?.seed || "";
      if (!rank || rank > 3) {
        const category = requestedScope === "all" ? "toàn StudyMap" : `khối ${requestedGrade}`;
        return json(res, 403, { error: `Tuần trước bạn chưa nằm trong Top 3 ${category}. Cùng cố gắng cho tuần này nhé!` });
      }
      if (claimSnapshot.exists) return json(res, 409, { error: "Phần thưởng tuần này đã được nhận rồi." });
      const rankEntry = ranked.docs[rank - 1];
      const rewardGrade = weeklyRewardGrade(requestedScope, leaderboardScope, rankEntry, grade);
      const awardResult = await grantWeeklyReward(db, {
        uid,
        grade: rewardGrade,
        scope: leaderboardScope,
        rank,
        week: requestedWeek,
        rewardPlan,
        profile,
        rankReward,
        points: ranked.docs[rank - 1].data().points,
        serverTimestamp: FieldValue.serverTimestamp
      });
      if (awardResult.error) return json(res, 409, { error: awardResult.error });
      if (awardResult.rainbowUnlocked || awardResult.petGranted) await updateLeaderboard(db, uid, awardResult.profile);
      return json(res, 200, {
        farm: awardResult.farm,
        profile: {
          frame: awardResult.profile.frame || "",
          owned: awardResult.profile.owned || ["default"],
          petCopies: awardResult.profile.petCopies
        },
        rank,
        award,
        egg: rankReward.egg,
        petGranted: awardResult.petGranted,
        petAwardId: awardResult.petAwardId,
        petChancePercent: awardResult.petChancePercent,
        petRollAttempted: awardResult.petRollAttempted,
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
      return json(res, 200, { ok: true, duplicate: Boolean(result.duplicate) });
    }

    if (action === "poll-votes-list") {
      const lessonId = validDocumentId(req.body.lessonId) ? req.body.lessonId : "";
      if (!lessonId) return json(res, 400, { error: "Mã bài khảo sát không hợp lệ." });
      const snapshot = await db.collection("studyPollVoters")
        .where("uid", "==", uid)
        .where("lessonId", "==", lessonId)
        .limit(100)
        .get();
      const votes = snapshot.docs.map((document) => {
        const data = document.data();
        return {
          id: document.id,
          voteId: data.voteId || document.id,
          lessonId: data.lessonId,
          choices: data.choices || [],
          satisfaction: data.satisfaction,
          createdAt: data.createdAt?.toDate?.().toISOString() || ""
        };
      }).sort((left, right) => right.createdAt.localeCompare(left.createdAt));
      return json(res, 200, { votes });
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
      const allowed = await consumeAiRateLimit(db, req, uid, action, 5, 60_000);
      if (!allowed) {
        return json(res, 429, { error: "Bạn thao tác quá nhanh. Hãy đợi một phút rồi thử lại nhé." });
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
      return json(res, 201, { saved: true, duplicate: feedbackWrite.duplicate, feedbackId });
    }

    if (action === "farm-read") {
      const farmRef = db.collection("studyFarms").doc(uid);
      const state = await db.runTransaction(async (transaction) => {
        const farmSnapshot = await transaction.get(farmRef);
        const saved = farmSnapshot.exists ? farmSnapshot.data() : null;
        const current = farmState(saved);
        const now = Date.now();
        let changed = refreshFarmWeather(current, now)
          || !farmSnapshot.exists
          || JSON.stringify(saved) !== JSON.stringify(current);
        changed = FARM_CATALOG.applyFarmWeather(current, now) || changed;
        changed = FARM_CATALOG.advancePetHunger(current, now) || changed;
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
        FARM_CATALOG.applyFarmWeather(state, now);
        FARM_CATALOG.advancePetHunger(state, now);
        let updatedGems = null;
        let earnedGems = null;
        let harvestedCount = null;
        let fedCount = null;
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
          patchStudyProfile(transaction, profileRef, profileSnapshot.exists ? profileSnapshot.data() : profile, { gems: updatedGems });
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
          patchStudyProfile(transaction, profileRef, profileSnapshot.exists ? profileSnapshot.data() : profile, { gems: updatedGems });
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
          const petEffects = FARM_CATALOG.activateGardenPetEffects(state, "hatch", now);
          const hatchDuration = FARM_CATALOG.getHatchDurationMs(
            Math.max(...selectedEggs.map((egg) => egg.hatchMs)),
            petEffects
          );
          state.incubatingEgg = {
            instanceId: crypto.randomUUID(),
            eggId: eggIds[0],
            eggIds,
            pets,
            startedAt: now,
            hatchAt: now + hatchDuration,
            hatchDurationMs: hatchDuration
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
            happiness: 100,
            hunger: 100,
            lastFedAt: now
          })));
          state.incubatingEgg = null;
        } else if (operation === "place-pet") {
          const instanceId = String(req.body.instanceId || "");
          if (!state.pets.some((item) => item.instanceId === instanceId)) {
            return { error: "Không tìm thấy pet này trong ba lô." };
          }
          if (state.gardenPetIds.includes(instanceId)) return { error: "Pet này đang ở trong vườn." };
          if (state.gardenPetIds.length >= FARM_GARDEN_PET_LIMIT) {
            return { error: `Vườn đã đủ ${FARM_GARDEN_PET_LIMIT} pet. Hãy cất một bạn vào ba lô trước nhé.` };
          }
          state.gardenPetIds.push(instanceId);
          state.pets = state.pets.map((pet) => pet.instanceId === instanceId ? { ...pet, lastFedAt: now } : pet);
        } else if (operation === "store-pet") {
          const instanceId = String(req.body.instanceId || "");
          if (!state.gardenPetIds.includes(instanceId)) return { error: "Pet này không ở trong vườn." };
          state.gardenPetIds = state.gardenPetIds.filter((id) => id !== instanceId);
        } else if (operation === "feed-pet") {
          const instanceId = String(req.body.instanceId || "");
          const feeding = FARM_CATALOG.feedGardenPets(state, [instanceId], now);
          if (feeding.error === "not-garden") return { error: "Chỉ có thể cho pet đang ở trong vườn ăn." };
          if (feeding.error === "already-full") return { error: "Pet này đã no rồi." };
          if (feeding.error === "not-enough-food") return { error: "Bạn chưa có thức ăn. Học bài để nhận hoặc mua 5 phần với 10 💎 nhé." };
          fedCount = feeding.fedCount;
        } else if (operation === "feed-all-pets") {
          const feeding = FARM_CATALOG.feedGardenPets(state, state.gardenPetIds, now);
          if (feeding.error === "already-full" || feeding.error === "empty") {
            return { error: "Các pet trong vườn đều đã no hoặc chưa có pet nào trong vườn." };
          }
          if (feeding.error === "not-enough-food") {
            return { error: `Cần ${feeding.required} phần thức ăn cho pet đang đói; hiện có ${state.petFood}.` };
          }
          fedCount = feeding.fedCount;
        } else if (operation === "buy-pet-food") {
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const gems = currentGemBalance(profileSnapshot.data()?.gems);
          const cost = FARM_CATALOG.petFeedGemCost;
          if (state.petFood + FARM_CATALOG.petFeedPurchaseAmount > 999) return { error: "Kho thức ăn đã gần đầy. Hãy cho pet ăn trước nhé." };
          if (gems < cost) return { error: `Cần ${cost} 💎 để mua ${FARM_CATALOG.petFeedPurchaseAmount} phần thức ăn.` };
          updatedGems = gems - cost;
          patchStudyProfile(transaction, profileRef, profileSnapshot.exists ? profileSnapshot.data() : profile, { gems: updatedGems });
          state.petFood += FARM_CATALOG.petFeedPurchaseAmount;
        } else if (operation === "swap-garden-pet") {
          const incomingInstanceId = String(req.body.incomingInstanceId || "");
          const outgoingInstanceId = String(req.body.outgoingInstanceId || "");
          if (!state.pets.some((item) => item.instanceId === incomingInstanceId)) {
            return { error: "Không tìm thấy pet muốn thả vào vườn trong ba lô." };
          }
          if (state.gardenPetIds.includes(incomingInstanceId)) return { error: "Pet muốn thả vào vườn đã ở trong vườn hoặc không hợp lệ." };
          if (!state.gardenPetIds.includes(outgoingInstanceId)) return { error: "Pet được chọn để cất không còn ở trong vườn." };
          state.gardenPetIds = FARM_CATALOG.swapGardenPet(state.gardenPetIds, incomingInstanceId, outgoingInstanceId);
          state.pets = state.pets.map((pet) => pet.instanceId === incomingInstanceId ? { ...pet, lastFedAt: now } : pet);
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
          state.gardenPetIds = state.gardenPetIds.filter((id) => id !== instanceId);
          state.equippedPets = state.equippedPets.filter((id) => id !== instanceId);
          patchStudyProfile(transaction, profileRef, currentProfile, { gems: updatedGems });
        } else if (operation === "sell-produce") {
          const produceId = String(req.body.seedId || "");
          const seed = SEEDS_BY_ID.get(produceId);
          const sellGems = seed?.sellGems || FARM_PRODUCE_PRICES[produceId];
          if (!Number.isSafeInteger(sellGems) || sellGems <= 0) return { error: "Nông sản này chưa có giá bán hợp lệ." };
          const quantity = Number(state.produce[produceId]) || 0;
          if (quantity <= 0) return { error: "Bạn chưa có nông sản này để bán." };
          const petEffects = FARM_CATALOG.combineFarmEffects(
            FARM_CATALOG.activateGardenPetEffects(state, "sell", now),
            FARM_CATALOG.getFarmWeatherEffects(state.weather)
          );
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
          const sale = FARM_CATALOG.getSaleGems(quantity * sellGems, petEffects);
          const gems = currentGemBalance(currentProfile.gems);
          updatedGems = Math.min(1_000_000_000, gems + sale);
          earnedGems = updatedGems - gems;
          state.produce[produceId] = 0;
          patchStudyProfile(transaction, profileRef, currentProfile, { gems: updatedGems });
        } else if (operation === "sell-crop") {
          const slot = Number(req.body.slot);
          if (!Number.isInteger(slot) || slot < 0 || slot >= state.plots.length || !state.plots[slot]) {
            return { error: "Không có cây ở ô đất này để bán." };
          }
          const crop = state.plots[slot];
          const seed = SEEDS_BY_ID.get(crop.seedId);
          if (!seed || !Number.isSafeInteger(seed.sellGems) || seed.sellGems <= 0) return { error: "Cây này chưa có giá bán hợp lệ." };
          const petEffects = FARM_CATALOG.combineFarmEffects(
            FARM_CATALOG.activateGardenPetEffects(state, "sell", now),
            FARM_CATALOG.getFarmWeatherEffects(state.weather)
          );
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
          const gems = currentGemBalance(currentProfile.gems);
          const sale = FARM_CATALOG.getSaleGems(seed.sellGems, petEffects);
          updatedGems = Math.min(1_000_000_000, gems + sale);
          earnedGems = updatedGems - gems;
          state.plots[slot] = null;
          patchStudyProfile(transaction, profileRef, currentProfile, { gems: updatedGems });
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
          const petEffects = FARM_CATALOG.combineFarmEffects(
            FARM_CATALOG.activateGardenPetEffects(state, "plant", now),
            FARM_CATALOG.getFarmWeatherEffects(state.weather)
          );
          state.seeds[seedId] -= 1;
          state.plots[slot] = {
            seedId,
            kind: seed.rarity === "common" ? "common" : "rare",
            plantedAt: now,
            wateredAt: FARM_CATALOG.getFarmWeatherConfig(state.weather).autoWater ? now : 0,
            lastSeedAt: now,
            growMs: FARM_CATALOG.getCropGrowMs(seed.growMs, petEffects)
          };
        } else if (operation === "water") {
          const slot = Math.floor(Number(req.body.slot));
          if (!Number.isInteger(Number(req.body.slot)) || slot < 0 || slot >= 6 || !state.plots[slot]) {
            return { error: "Không có cây ở ô đất này." };
          }
          if (FARM_CATALOG.isCropExhausted(state.plots[slot], SEEDS_BY_ID.get(state.plots[slot].seedId))) {
            return { error: "Cây đã thu hoạch hết trái; cây vẫn được giữ lại trong ô đất." };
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
          if (FARM_CATALOG.isCropExhausted(crop, seed)) {
            return { error: "Cây đã thu hoạch hết trái; cây vẫn được giữ lại trong ô đất." };
          }
          if (now - crop.plantedAt < (Number(crop.growMs) || seed?.growMs || (crop.kind === "rare" ? 4 * 60 * 60 * 1000 : 60 * 60 * 1000))) {
            return { error: "Cây vẫn đang lớn, mình chờ thêm một chút nhé." };
          }
          if (!crop.wateredAt) return { error: "Cây cần được tưới trước khi thu hoạch." };
          const produceId = seed?.id || (crop.kind === "rare" ? "dragon-fruit" : "carrot");
          if ((Number(state.produce[produceId]) || 0) >= 999) {
            return { error: "Kho nông sản này đã đầy, hãy bán bớt trước khi thu hoạch." };
          }
          const petEffects = FARM_CATALOG.combineFarmEffects(
            FARM_CATALOG.activateGardenPetEffects(state, "harvest", now),
            FARM_CATALOG.getFarmWeatherEffects(state.weather)
          );
          state.produce[produceId] = Math.min(999, (Number(state.produce[produceId]) || 0) + 1);
          const harvestRewards = FARM_CATALOG.applyHarvestPassives(state, produceId, petEffects);
          if (harvestRewards.bonusGem) {
            const profileRef = db.collection("studyProfiles").doc(uid);
            const profileSnapshot = await transaction.get(profileRef);
            const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
            const gems = currentGemBalance(currentProfile.gems);
            updatedGems = Math.min(1_000_000_000, gems + 1);
            earnedGems = updatedGems - gems;
            patchStudyProfile(transaction, profileRef, currentProfile, { gems: updatedGems });
          }
          state.plots[slot] = FARM_CATALOG.nextCropAfterHarvest(
            crop,
            seed,
            now,
            FARM_CATALOG.getCropGrowMs(seed.regrowMs, petEffects)
          );
        } else if (operation === "harvest-all") {
          const petEffects = FARM_CATALOG.combineFarmEffects(
            FARM_CATALOG.getGardenPetEffects(state, "harvest", now),
            FARM_CATALOG.getFarmWeatherEffects(state.weather)
          );
          const harvestResult = FARM_CATALOG.harvestReadyCrops(state.plots, state.produce, now, {
            effects: petEffects,
            seeds: state.seeds,
            pets: state.pets,
            gardenPetIds: state.gardenPetIds
          });
          if (!harvestResult.harvestedCount) {
            return { error: "Chưa có cây nào đủ điều kiện thu hoạch tất cả." };
          }
          const profileRef = db.collection("studyProfiles").doc(uid);
          const profileSnapshot = await transaction.get(profileRef);
          const currentProfile = profileSnapshot.exists ? profileSnapshot.data() : profile;
          const gems = currentGemBalance(currentProfile.gems);
          if (gems < FARM_CATALOG.bulkHarvestCost) {
            return { error: `Cần ${FARM_CATALOG.bulkHarvestCost} 💎 để thu hoạch tất cả.` };
          }
          FARM_CATALOG.activateGardenPetEffects(state, "harvest", now);
          updatedGems = Math.min(1_000_000_000, gems - FARM_CATALOG.bulkHarvestCost + harvestResult.bonusGems);
          earnedGems = harvestResult.bonusGems;
          patchStudyProfile(transaction, profileRef, currentProfile, { gems: updatedGems });
          state.plots = harvestResult.plots;
          state.produce = harvestResult.produce;
          state.seeds = harvestResult.seeds;
          state.pets = harvestResult.pets;
          harvestedCount = harvestResult.harvestedCount;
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
          patchStudyProfile(transaction, profileRef, profileSnapshot.exists ? profileSnapshot.data() : profile, { gems: updatedGems });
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
          earnedGems,
          harvestedCount,
          fedCount
        };
      });
      if (result.error) return json(res, 409, { error: result.error });
      return json(res, 200, {
        farm: result.farm,
        shop: result.shop,
        ...(result.gems === null ? {} : { gems: result.gems }),
        ...(result.earnedGems === null ? {} : { earnedGems: result.earnedGems }),
        ...(result.harvestedCount === null ? {} : { harvestedCount: result.harvestedCount }),
        ...(result.fedCount === null ? {} : { fedCount: result.fedCount })
      });
    }

    return json(res, 400, { error: "Thao tác StudyMap không hợp lệ." });
  } catch (error) {
    console.error("StudyMap API error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.includes("FIREBASE_SERVICE_ACCOUNT")
      || errorMessage.includes("Service account")
      || errorMessage.includes("private_key")
      || errorMessage.includes("Không tải được Firebase Admin SDK")
      || errorMessage.includes("Firebase Admin credential")
      || errorMessage.includes("FIREBASE_PROJECT_ID")
      || errorMessage.includes("Firebase Admin đã khởi tạo")) {
      return json(res, 503, { error: errorMessage });
    }
    const status = Number(error?.status);
    if (status >= 400 && status < 500) {
      return json(res, status, { error: "Cơ sở dữ liệu từ chối yêu cầu." });
    }
    return json(res, 503, {
      error: "Các cơ sở dữ liệu hiện không xử lý được yêu cầu; hãy thử lại sau."
    });
  }
}

handler.authenticate = async (req) => {
  const app = await firebase();
  const user = await authenticatedUser(req, app);
  return user ? { user, db: getFirestore(app) } : null;
};
handler.saveResourceHearts = saveResourceHearts;
handler.farmState = farmState;
handler.grantWeeklyReward = grantWeeklyReward;
handler.weeklyRewardForRank = weeklyRewardForRank;
handler.getWeeklyRewardPlan = getWeeklyRewardPlan;
handler.weeklyRewardGrade = weeklyRewardGrade;
handler.weeklyPetDropChanceForRank = weeklyPetDropChanceForRank;
handler.weeklyMysteryPetCandidates = weeklyMysteryPetCandidates;
handler.selectWeeklyMysteryPet = selectWeeklyMysteryPet;
handler.weekKey = weekKey;
handler.priorWeekKey = priorWeekKey;

module.exports = handler;
