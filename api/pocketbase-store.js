const DEFAULT_POCKETBASE_URL = "https://222.255.180.168.sslip.io";
const STORE_ROUTE = "/api/studymap/store";
const STORE_PROBE_PATH = "studyMapHealthChecks/probe";
const STORE_WRITE_PROBE_PATH = "studyMapHealthChecks/writeProbe";
const STORE_FIELDS = ["path", "data", "version", "updated_at"];

const COLLECTIONS = Object.freeze({
  profiles: "study_profiles",
  resources: "study_resources",
  farms: "study_farms",
  leaderboard: "study_leaderboard_entries",
  feedback: "study_feedback",
  pollVotes: "study_poll_votes",
  pollStats: "study_poll_stats"
});

function getPocketBaseUrl() {
  return process.env.POCKETBASE_URL?.trim()
    || DEFAULT_POCKETBASE_URL;
}

async function checkHealth(timeoutMs = 2_000) {
  let response;
  try {
    response = await fetch(`${getPocketBaseUrl()}/api/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch (error) {
    throw new Error("PocketBase health check failed or timed out.", { cause: error });
  }
  if (!response.ok) {
    throw new Error(`PocketBase health check failed (HTTP ${response.status}).`);
  }
  return true;
}

function isConfigured() {
  return Boolean(
    process.env.POCKETBASE_ADMIN_EMAIL
    && process.env.POCKETBASE_ADMIN_PASSWORD
  );
}

function isMirrorEnabled() {
  return false;
}

function isPrimaryReady() {
  return isConfigured();
}

async function createAdminClient() {
  if (!isConfigured()) {
    throw new Error("PocketBase is not configured. Set POCKETBASE_ADMIN_EMAIL and POCKETBASE_ADMIN_PASSWORD.");
  }
  const { default: PocketBase } = await import("pocketbase");
  const client = new PocketBase(getPocketBaseUrl());
  client.autoCancellation(false);
  await client.collection("_superusers").authWithPassword(
    process.env.POCKETBASE_ADMIN_EMAIL,
    process.env.POCKETBASE_ADMIN_PASSWORD
  );
  return client;
}

async function checkStore() {
  let client;
  try {
    client = await createAdminClient();
  } catch (error) {
    throw Object.assign(new Error("PocketBase superuser authentication failed."), {
      storeStage: "auth",
      status: Number(error?.status) || 0
    });
  }

  let collection;
  try {
    collection = await client.collections.getOne("study_documents");
  } catch (error) {
    throw Object.assign(new Error("PocketBase study_documents collection is unavailable."), {
      storeStage: "schema",
      status: Number(error?.status) || 0
    });
  }

  const fields = new Set(collection.fields.map((field) => field.name));
  const missingFields = STORE_FIELDS.filter((field) => !fields.has(field));
  if (missingFields.length) {
    throw Object.assign(new Error(`PocketBase study_documents collection is missing fields: ${missingFields.join(", ")}.`), {
      storeStage: "schema",
      status: 400
    });
  }

  let result;
  try {
    result = await client.send(STORE_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: { operation: "read", path: STORE_PROBE_PATH }
    });
  } catch (error) {
    const responseMessage = error?.response?.details
      || error?.response?.message
      || error?.originalError?.response?.details
      || error?.originalError?.response?.message;
    throw Object.assign(new Error("PocketBase document store route failed."), {
      storeStage: "route",
      status: Number(error?.status) || 0,
      storeError: typeof responseMessage === "string" ? responseMessage.slice(0, 300) : ""
    });
  }

  if (typeof result?.exists !== "boolean") {
    throw Object.assign(new TypeError("PocketBase document store returned an invalid health-check response."), {
      storeStage: "route",
      status: 200
    });
  }

  let writeResult;
  try {
    writeResult = await client.send(STORE_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: {
        operation: "commit",
        reads: [],
        writes: [
          {
            type: "set",
            path: STORE_WRITE_PROBE_PATH,
            data: { probe: "pocketbase-write", checkedAt: new Date().toISOString() },
            merge: true
          }
        ]
      }
    });
  } catch (error) {
    const responseMessage = error?.response?.details
      || error?.response?.message
      || error?.originalError?.response?.details
      || error?.originalError?.response?.message;
    throw Object.assign(new Error("PocketBase document store write probe failed."), {
      storeStage: "write",
      status: Number(error?.status) || 0,
      storeError: typeof responseMessage === "string" ? responseMessage.slice(0, 300) : ""
    });
  }
  if (writeResult?.committed !== true) {
    throw Object.assign(new Error("PocketBase document store did not confirm the write probe."), {
      storeStage: "write",
      status: 200
    });
  }
  try {
    const writtenProbe = await client.send(STORE_ROUTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: { operation: "read", path: STORE_WRITE_PROBE_PATH }
    });
    if (!writtenProbe?.exists || writtenProbe.data?.probe !== "pocketbase-write") {
      throw new Error("PocketBase write probe could not be read back.");
    }
  } catch (error) {
    const responseMessage = error?.response?.details
      || error?.response?.message
      || error?.originalError?.response?.details
      || error?.originalError?.response?.message;
    throw Object.assign(new Error("PocketBase document store write probe could not be verified."), {
      storeStage: "verify",
      status: Number(error?.status) || 0,
      storeError: typeof responseMessage === "string" ? responseMessage.slice(0, 300) : ""
    });
  }
  return true;
}

function uidFilter(client, uid) {
  if (typeof uid !== "string" || !uid.trim()) throw new TypeError("A verified Firebase uid is required.");
  return client.filter("firebase_uid = {:uid}", { uid });
}

async function findFirst(client, collectionName, filter) {
  try {
    return await client.collection(collectionName).getFirstListItem(filter);
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

async function upsert(client, collectionName, filter, data) {
  const collection = client.collection(collectionName);
  const current = await findFirst(client, collectionName, filter);
  if (current) return collection.update(current.id, data);
  try {
    return await collection.create(data);
  } catch (error) {
    if (error?.status !== 400) throw error;
    const racedRecord = await findFirst(client, collectionName, filter);
    if (!racedRecord) throw error;
    return collection.update(racedRecord.id, data);
  }
}

function revisionIsNewer(candidate, existing) {
  if (candidate === null || candidate === undefined || existing === null || existing === undefined) {
    return false;
  }
  try {
    return BigInt(String(candidate)) > BigInt(String(existing));
  } catch {
    return String(candidate).localeCompare(String(existing)) > 0;
  }
}

async function upsertVersioned(client, collectionName, filter, data) {
  const collection = client.collection(collectionName);
  const current = await findFirst(client, collectionName, filter);
  if (current && revisionIsNewer(current.revision, data.revision)) return current;
  if (current) return collection.update(current.id, data);
  try {
    return await collection.create(data);
  } catch (error) {
    if (error?.status !== 400) throw error;
    const racedRecord = await findFirst(client, collectionName, filter);
    if (!racedRecord) throw error;
    if (revisionIsNewer(racedRecord.revision, data.revision)) return racedRecord;
    return collection.update(racedRecord.id, data);
  }
}

async function remove(client, collectionName, filter) {
  const record = await findFirst(client, collectionName, filter);
  if (!record) return false;
  await client.collection(collectionName).delete(record.id);
  return true;
}

async function mirrorAccount({ uid, profile, farm, profileRevision, farmRevision }) {
  if (!isMirrorEnabled()) return;
  const client = await createAdminClient();
  const now = new Date().toISOString();
  const filter = uidFilter(client, uid);
  const writes = [];
  if (profile) {
    const storedProfile = { ...profile };
    delete storedProfile.gems;
    const profileData = {
      firebase_uid: uid,
      profile: storedProfile,
      ...(profileRevision !== null && profileRevision !== undefined
        ? { revision: String(profileRevision), source_revision: String(profileRevision) }
        : {}),
      updated_at: now
    };
    const profileRecord = await upsertVersioned(
      client,
      COLLECTIONS.profiles,
      filter,
      profileData
    );
    const acceptedProfile = revisionIsNewer(profileRecord.revision, profileRevision)
      ? null
      : profile;
    if (acceptedProfile) {
      const currentResources = await findFirst(client, COLLECTIONS.resources, filter);
      if (!currentResources || !revisionIsNewer(currentResources.source_revision, profileRevision)) {
        writes.push(upsert(client, COLLECTIONS.resources, filter, {
          firebase_uid: uid,
          gems: Math.max(0, Math.floor(Number(acceptedProfile.gems) || 0)),
          ...(profileRevision !== null && profileRevision !== undefined
            ? { source_revision: String(profileRevision) }
            : {}),
          updated_at: now
        }));
      }
    }
  }
  if (farm) {
    const farmData = {
      firebase_uid: uid,
      farm,
      ...(farmRevision !== null && farmRevision !== undefined
        ? { revision: String(farmRevision), source_revision: String(farmRevision) }
        : {}),
      updated_at: now
    };
    writes.push(upsertVersioned(client, COLLECTIONS.farms, filter, farmData));
  }
  await Promise.all(writes);
}

async function mirrorResources(uid, { hearts, gems, sourceRevision }) {
  if (!isMirrorEnabled()) return null;
  const client = await createAdminClient();
  const data = { firebase_uid: uid, updated_at: new Date().toISOString() };
  if (Number.isSafeInteger(hearts) && hearts >= 0 && hearts <= 5) data.hearts = hearts;
  if (Number.isSafeInteger(gems) && gems >= 0) data.gems = gems;
  if (sourceRevision !== undefined && sourceRevision !== null) {
    const current = await findFirst(client, COLLECTIONS.resources, uidFilter(client, uid));
    if (current && revisionIsNewer(current.source_revision, sourceRevision)) {
      delete data.gems;
    } else {
      data.source_revision = String(sourceRevision);
    }
  }
  return upsert(client, COLLECTIONS.resources, uidFilter(client, uid), data);
}

async function mirrorLeaderboardEntry(entry) {
  if (!isMirrorEnabled()) return null;
  const client = await createAdminClient();
  const filter = client.filter(
    "week_start = {:week} && scope = {:scope} && firebase_uid = {:uid}",
    { week: entry.week_start, scope: entry.scope, uid: entry.firebase_uid }
  );
  return upsert(client, COLLECTIONS.leaderboard, filter, {
    ...entry,
    updated_at: entry.updated_at || new Date().toISOString()
  });
}

async function mirrorLeaderboardEntries(entries, weekStart, scope) {
  if (!isMirrorEnabled()) return;
  const client = await createAdminClient();
  await Promise.all(entries.map((entry) => {
    const data = {
      week_start: weekStart,
      scope,
      firebase_uid: entry.uid,
      display_name: entry.displayName || "Học sinh StudyMap",
      grade: String(entry.grade || ""),
      avatar: entry.avatar || "default",
      pet: entry.pet || "",
      frame: entry.frame || "",
      points: Math.max(0, Number(entry.points) || 0),
      updated_at: entry.updatedAt || new Date().toISOString()
    };
    const filter = client.filter(
      "week_start = {:week} && scope = {:scope} && firebase_uid = {:uid}",
      { week: weekStart, scope, uid: entry.uid }
    );
    return upsert(client, COLLECTIONS.leaderboard, filter, data);
  }));
}

async function mirrorFeedback({ feedbackId, uid, text, displayName, createdAt }) {
  if (!isMirrorEnabled()) return null;
  const client = await createAdminClient();
  const filter = client.filter("feedback_id = {:feedbackId}", { feedbackId });
  const existing = await findFirst(client, COLLECTIONS.feedback, filter);
  if (existing) {
    if (existing.firebase_uid !== uid || existing.text !== text) {
      throw new Error("Feedback id collision; existing record was not modified.");
    }
    return existing;
  }
  return client.collection(COLLECTIONS.feedback).create({
    feedback_id: feedbackId,
    firebase_uid: uid,
    text,
    display_name: displayName || "Học sinh StudyMap",
    created_at: createdAt || new Date().toISOString()
  });
}

async function mirrorPollVote({ voteId, uid, lessonId, choices, satisfaction, createdAt }) {
  if (!isMirrorEnabled()) return null;
  const client = await createAdminClient();
  const filter = client.filter("vote_id = {:voteId}", { voteId });
  const existing = await findFirst(client, COLLECTIONS.pollVotes, filter);
  if (existing) {
    if (existing.firebase_uid !== uid
      || existing.lesson_id !== lessonId
      || Number(existing.satisfaction) !== satisfaction
      || JSON.stringify(existing.choices) !== JSON.stringify(choices)) {
      throw new Error("Poll vote id collision; existing record was not modified.");
    }
    return existing;
  }
  return client.collection(COLLECTIONS.pollVotes).create({
    vote_id: voteId,
    firebase_uid: uid,
    lesson_id: lessonId,
    choices,
    satisfaction,
    created_at: createdAt || new Date().toISOString()
  });
}

async function mirrorPollStats(lessonId, stats) {
  if (!isMirrorEnabled()) return null;
  const client = await createAdminClient();
  const filter = client.filter("lesson_id = {:lessonId}", { lessonId });
  const existing = await findFirst(client, COLLECTIONS.pollStats, filter);
  const maxCounts = (current, incoming) => Object.fromEntries(
    [...new Set([...Object.keys(current || {}), ...Object.keys(incoming || {})])].map((key) => [
      key,
      Math.max(0, Number(current?.[key]) || 0, Number(incoming?.[key]) || 0)
    ])
  );
  return upsert(client, COLLECTIONS.pollStats, filter, {
    lesson_id: lessonId,
    votes: Math.max(0, Number(existing?.votes) || 0, Number(stats.votes) || 0),
    satisfaction_total: Math.max(
      0,
      Number(existing?.satisfaction_total) || 0,
      Number(stats.satisfactionTotal) || 0
    ),
    satisfaction_counts: maxCounts(existing?.satisfaction_counts, stats.satisfactionCounts),
    options: maxCounts(existing?.options, stats.options),
    updated_at: new Date().toISOString()
  });
}

async function getProfile(uid) {
  const client = await createAdminClient();
  const filter = uidFilter(client, uid);
  const [profile, resources] = await Promise.all([
    findFirst(client, COLLECTIONS.profiles, filter),
    findFirst(client, COLLECTIONS.resources, filter)
  ]);
  if (!profile) return null;
  return {
    ...profile.profile,
    gems: Math.max(0, Number(resources?.gems) || 0)
  };
}

async function getResources(uid) {
  const client = await createAdminClient();
  return findFirst(client, COLLECTIONS.resources, uidFilter(client, uid));
}

async function getFarm(uid) {
  const client = await createAdminClient();
  return findFirst(client, COLLECTIONS.farms, uidFilter(client, uid));
}

async function listLeaderboard(weekStart, scope) {
  const client = await createAdminClient();
  return client.collection(COLLECTIONS.leaderboard).getList(1, 30, {
    filter: client.filter("week_start = {:week} && scope = {:scope}", { week: weekStart, scope }),
    sort: "-points,+updated_at"
  });
}

async function listFeedback() {
  const client = await createAdminClient();
  return client.collection(COLLECTIONS.feedback).getList(1, 100, { sort: "-created_at" });
}

async function getPollStats(lessonId) {
  const client = await createAdminClient();
  return findFirst(
    client,
    COLLECTIONS.pollStats,
    client.filter("lesson_id = {:lessonId}", { lessonId })
  );
}

async function listPollVotes(uid, lessonId) {
  const client = await createAdminClient();
  const result = await client.collection(COLLECTIONS.pollVotes).getList(1, 100, {
    filter: client.filter("firebase_uid = {:uid} && lesson_id = {:lessonId}", { uid, lessonId }),
    sort: "-created_at"
  });
  return result.items;
}

module.exports = {
  COLLECTIONS,
  checkStore,
  checkHealth,
  createAdminClient,
  getFarm,
  getPocketBaseUrl,
  getPollStats,
  getProfile,
  getResources,
  isConfigured,
  isMirrorEnabled,
  isPrimaryReady,
  listFeedback,
  listLeaderboard,
  listPollVotes,
  mirrorAccount,
  mirrorFeedback,
  mirrorLeaderboardEntries,
  mirrorPollStats,
  mirrorPollVote,
  mirrorResources,
  revisionIsNewer,
  remove,
  uidFilter,
  upsert
};
