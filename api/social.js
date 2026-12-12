const crypto = require("node:crypto");
const { request, rpc } = require("./supabase");
const {
  moderateUserText,
  ModerationUnavailableError,
  hasBlockedModerationText
} = require("./content-moderation");

const SOCIAL_ACTIONS = new Set([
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

class SocialRequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "SocialRequestError";
    this.status = status;
  }
}

function requireUuid(value, message) {
  if (typeof value !== "string"
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new SocialRequestError(message);
  }
  return value;
}

async function socialRpc(uid, action, body = {}) {
  const result = await rpc("studymap_social_action", {
    p_firebase_uid: uid,
    p_action: action,
    p_target_public_id: body.targetId || null,
    p_request_id: body.requestId || null,
    p_message_id: body.messageId || null,
    p_text: body.message || null
  });
  if (!result || typeof result !== "object") {
    throw new Error("Supabase trả về kết quả kết bạn không hợp lệ.");
  }
  if (result.rateLimited) {
    throw new SocialRequestError("Bạn thao tác hơi nhanh. Hãy đợi một chút rồi thử lại nhé.", 429);
  }
  if (result.ok === false) {
    throw new SocialRequestError(result.error || "Không thể hoàn tất yêu cầu kết bạn lúc này.", result.status || 409);
  }
  return result;
}

async function handleSocialAction(uid, action, body) {
  if (!SOCIAL_ACTIONS.has(action)) {
    throw new SocialRequestError("Hành động kết bạn không hợp lệ.");
  }

  if (action === "friends-search") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 40) {
      throw new SocialRequestError("Hãy nhập đúng tên hiển thị (tối đa 40 ký tự).");
    }
    await socialRpc(uid, "limit-search");
    const filterName = `eq."${name.replaceAll('"', '""')}"`;
    const rows = await request(
      `study_profiles?profile->>displayName=${encodeURIComponent(filterName)}&select=firebase_uid,public_id,profile&limit=6`
    );
    const matches = (Array.isArray(rows) ? rows : [])
      .filter((row) => row.firebase_uid !== uid
        && row.profile?.displayName === name
        && row.profile?.displayName !== "Học sinh StudyMap"
        && row.profile?.displayNameModerationVersion === 2
        && typeof row.public_id === "string")
      .slice(0, 5)
      .map((row) => ({
        id: row.public_id,
        displayName: row.profile.displayName,
        grade: ["6", "7", "8", "9"].includes(String(row.profile.grade)) ? String(row.profile.grade) : "",
        avatar: ["default", "sunrise", "comet", "lotus", "phoenix"].includes(row.profile.avatar)
          ? row.profile.avatar
          : "default"
      }));
    return { matches };
  }

  if (action === "friends-list") return socialRpc(uid, "list");
  if (action === "friends-request") {
    return socialRpc(uid, "send-request", {
      targetId: requireUuid(body.targetId, "Người dùng này không hợp lệ.")
    });
  }
  if (action === "friends-accept" || action === "friends-reject") {
    return socialRpc(uid, action === "friends-accept" ? "accept-request" : "reject-request", {
      requestId: requireUuid(body.requestId, "Lời mời kết bạn không hợp lệ.")
    });
  }
  if (action === "friends-block") {
    return socialRpc(uid, "block", {
      targetId: requireUuid(body.targetId, "Người dùng này không hợp lệ.")
    });
  }
  if (action === "chat-messages") {
    return socialRpc(uid, "get-messages", {
      targetId: requireUuid(body.targetId, "Cuộc trò chuyện không hợp lệ.")
    });
  }
  if (action === "chat-report") {
    return socialRpc(uid, "report-message", {
      messageId: requireUuid(body.messageId, "Tin nhắn cần báo cáo không hợp lệ.")
    });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 500) {
    throw new SocialRequestError("Tin nhắn cần có từ 1 đến 500 ký tự.");
  }
  const targetId = requireUuid(body.targetId, "Cuộc trò chuyện không hợp lệ.");
  const messageId = body.messageId
    ? requireUuid(body.messageId, "Mã tin nhắn không hợp lệ.")
    : crypto.randomUUID();
  if (hasBlockedModerationText(message)) {
    throw new SocialRequestError("Tin nhắn chưa phù hợp. Hãy viết lời nhắn lịch sự nhé.", 422);
  }
  await socialRpc(uid, "limit-chat-send", { targetId });
  let moderation;
  try {
    moderation = await moderateUserText(message, "chatMessage");
  } catch (error) {
    if (error instanceof ModerationUnavailableError) {
      throw new SocialRequestError(error.message, 503);
    }
    throw error;
  }
  if (!moderation.allowed) {
    throw new SocialRequestError("Tin nhắn chưa phù hợp. Hãy viết lời nhắn lịch sự và không chia sẻ thông tin liên lạc cá nhân.", 422);
  }
  return socialRpc(uid, "send-message", { targetId, messageId, message });
}

module.exports = { SOCIAL_ACTIONS, SocialRequestError, handleSocialAction };
