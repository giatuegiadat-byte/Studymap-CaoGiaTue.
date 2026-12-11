const { createHash } = require("node:crypto");

const poolCursors = new Map();

function rotateApiKeys(apiKeys, poolName) {
  const uniqueApiKeys = [...new Set(apiKeys.filter(Boolean))];
  if (uniqueApiKeys.length < 2) return uniqueApiKeys;

  const poolId = `${poolName}:${createHash("sha256").update(uniqueApiKeys.join("\0")).digest("hex")}`;
  const startIndex = poolCursors.get(poolId) || 0;
  poolCursors.set(poolId, (startIndex + 1) % uniqueApiKeys.length);
  return [...uniqueApiKeys.slice(startIndex), ...uniqueApiKeys.slice(0, startIndex)];
}

module.exports = { rotateApiKeys };
