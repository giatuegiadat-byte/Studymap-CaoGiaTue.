const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const requiredFiles = [
  "index.html",
  "style.css",
  "script.js",
  "data/question-bank.js",
  "farm-catalog.js",
  "study-features.js",
  "package.json",
  "vercel.json",
  "firebase.json",
  "firestore.indexes.json",
  "api/study.js",
  "api/_study-profile.js",
  "api/fallback-database.js",
  "api/pocketbase-database.js",
  "api/supabase-database.js",
  "api/pocketbase-store.js",
  "supabase-schema.sql",
  "pb_schema.json",
  "pb_hooks/studymap.pb.js",
  "scripts/install-pocketbase-hook.sh",
  "api/_account-snapshot.js",
  "api/_login-rewards.js",
  "api/supabase.js",
  "scripts/backfill-supabase-accounts.js",
  "scripts/migrate-firestore-to-pocketbase.js",
  "supabase-schema.sql",
  "api/_leaderboard-ranking.js",
  "api/rate-limit.js",
  "api/reward-validation.js",
  "api/question-validation.js",
  "api/content-moderation.js",
  "api/score-pronunciation.js"
];
const missingFiles = requiredFiles.filter((file) => !fs.existsSync(path.join(root, file)));

if (missingFiles.length) {
  console.error("Thiếu file cần thiết để deploy:");
  for (const file of missingFiles) console.error(`- ${file}`);
  process.exitCode = 1;
} else {
  console.log("Đủ các file chính để deploy StudyMap lên Vercel.");
}

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)]
  .map((match) => match[1].split("?")[0])
  .filter((source) => !/^(?:https?:)?\/\//i.test(source));
const missingScripts = scriptSources.filter((source) => !fs.existsSync(path.join(root, source)));
const questionBankIndex = scriptSources.indexOf("data/question-bank.js");
const appScriptIndex = scriptSources.indexOf("script.js");

if (missingScripts.length) {
  console.error("index.html đang tham chiếu tới script không có trong thư mục deploy:");
  for (const file of missingScripts) console.error(`- ${file}`);
  process.exitCode = 1;
}
if (questionBankIndex < 0 || appScriptIndex < 0 || questionBankIndex > appScriptIndex) {
  console.error("data/question-bank.js phải được tải trước script.js.");
  process.exitCode = 1;
}

const api = fs.readFileSync(path.join(root, "api/study.js"), "utf8");
if (!/require\(["']\.\.\/farm-catalog["']\)/.test(api)) {
  console.error("Không tìm thấy import farm-catalog.js trong api/study.js.");
  process.exitCode = 1;
}
if (!/require\(["']\.\/content-moderation["']\)/.test(api)) {
  console.error("Không tìm thấy import content-moderation.js trong api/study.js.");
  process.exitCode = 1;
}

const firebaseConfig = JSON.parse(fs.readFileSync(path.join(root, "firebase.json"), "utf8"));
if (firebaseConfig.firestore?.indexes !== "firestore.indexes.json") {
  console.error("firebase.json phải khai báo firestore.indexes.json.");
  process.exitCode = 1;
}

const firestoreIndexes = JSON.parse(fs.readFileSync(path.join(root, "firestore.indexes.json"), "utf8"));
const hasWeeklyLeaderboardIndex = firestoreIndexes.indexes?.some((index) =>
  index.collectionGroup === "entries"
  && index.queryScope === "COLLECTION"
  && index.fields?.some((field) => field.fieldPath === "points" && field.order === "DESCENDING")
  && index.fields?.some((field) => field.fieldPath === "updatedAt" && field.order === "ASCENDING")
);
if (!hasWeeklyLeaderboardIndex) {
  console.error("Thiếu composite index sắp xếp bảng tuần theo điểm và thời gian.");
  process.exitCode = 1;
}
