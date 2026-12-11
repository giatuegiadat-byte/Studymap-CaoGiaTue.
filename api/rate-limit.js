const { createHash } = require("node:crypto");
const { isIP } = require("node:net");

async function consumeRateLimit(db, uid, action, limit, windowMs, now = Date.now()) {
  const documentId = createHash("sha256")
    .update(`${action}\0${uid}`)
    .digest("hex");
  const reference = db.collection("apiRateLimits").doc(documentId);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    const saved = snapshot.exists ? snapshot.data() : {};
    const windowStartedAt = Number(saved.windowStartedAt) || 0;
    const currentCount = Number(saved.count) || 0;
    if (windowStartedAt > now - windowMs && currentCount >= limit) return false;

    transaction.set(reference, {
      action,
      windowStartedAt: windowStartedAt > now - windowMs ? windowStartedAt : now,
      count: windowStartedAt > now - windowMs ? currentCount + 1 : 1
    });
    return true;
  });
}

function clientIp(req) {
  const headers = req?.headers || {};
  const realIp = headers["x-real-ip"];
  if (typeof realIp === "string" && isIP(realIp.trim())) return realIp.trim();

  const forwardedFor = headers["x-forwarded-for"];
  if (typeof forwardedFor === "string") {
    const addresses = forwardedFor.split(",").map((address) => address.trim());
    for (let index = addresses.length - 1; index >= 0; index -= 1) {
      if (isIP(addresses[index])) return addresses[index];
    }
  }

  const remoteAddress = req?.socket?.remoteAddress;
  return typeof remoteAddress === "string" && isIP(remoteAddress)
    ? remoteAddress
    : null;
}

async function consumeAiRateLimit(db, req, uid, action, userLimit, windowMs, ipLimit = 20, now = Date.now()) {
  const userAllowed = await consumeRateLimit(db, `user:${uid}`, action, userLimit, windowMs, now);
  if (!userAllowed) return false;

  const ip = clientIp(req);
  if (!ip) return true;
  return consumeRateLimit(db, `ip:${ip}`, "ai-global", ipLimit, windowMs, now);
}

module.exports = { consumeRateLimit, consumeAiRateLimit, clientIp };
