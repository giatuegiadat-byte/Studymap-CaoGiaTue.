const assert = require("node:assert/strict");
const { test } = require("node:test");
const { mergePublicFeedback } = require("../api/public-feedback");

test("merges Supabase and legacy Firebase feedback by stable ID", () => {
  const merged = mergePublicFeedback(
    [
      { id: "shared", text: "new", displayName: "An", createdAt: "2026-12-12T10:00:00Z" },
      { id: "supabase-only", text: "saved", displayName: "Bình", createdAt: "2026-12-12T08:00:00Z" }
    ],
    [
      { id: "shared", text: "new", displayName: "An", createdAt: "2026-12-12T10:00:00Z" },
      { id: "firebase-only", text: "older feedback", displayName: "Chi", createdAt: "2026-12-11T08:00:00Z" }
    ]
  );

  assert.deepEqual(merged.map((item) => item.id), ["shared", "supabase-only", "firebase-only"]);
});

test("keeps the newest feedback first and applies a bounded history limit", () => {
  const items = Array.from({ length: 5 }, (_, index) => ({
    id: String(index),
    text: `feedback ${index}`,
    displayName: "Student",
    createdAt: new Date(Date.UTC(2026, 11, 12, index)).toISOString()
  }));
  const result = mergePublicFeedback([], items, 3);

  assert.deepEqual(result.map((item) => item.id), ["4", "3", "2"]);
});
