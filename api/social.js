const DISABLED_SOCIAL_ACTIONS = new Set([
  "friends-search",
  "friends-list",
  "friends-request",
  "friends-accept",
  "friends-reject",
  "friends-block",
  "chat-messages",
  "chat-send",
  "chat-report"
]);

const CHAT_DISABLED_MESSAGE = "Tính năng bạn bè và trò chuyện đã tạm ngừng.";

module.exports = { CHAT_DISABLED_MESSAGE, DISABLED_SOCIAL_ACTIONS };
