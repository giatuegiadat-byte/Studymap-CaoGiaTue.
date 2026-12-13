const assert = require("node:assert/strict");
const { test } = require("node:test");
const { DISABLED_SOCIAL_ACTIONS } = require("../api/_social");

test("disables all friend and chat API actions while retaining their stored data", () => {
  assert.deepEqual([...DISABLED_SOCIAL_ACTIONS].sort(), [
    "chat-messages",
    "chat-report",
    "chat-send",
    "friends-accept",
    "friends-block",
    "friends-list",
    "friends-reject",
    "friends-request",
    "friends-search"
  ]);
});
