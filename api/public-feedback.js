function mergePublicFeedback(supabaseItems, firebaseItems, limit = 100) {
  const byId = new Map();
  for (const item of [...supabaseItems, ...firebaseItems]) {
    if (!item || typeof item.text !== "string") continue;
    const key = typeof item.id === "string" && item.id
      ? item.id
      : JSON.stringify([item.text, item.displayName || "", item.createdAt || ""]);
    byId.set(key, item);
  }
  return [...byId.values()]
    .sort((left, right) => (Date.parse(right.createdAt) || 0) - (Date.parse(left.createdAt) || 0))
    .slice(0, limit);
}

module.exports = { mergePublicFeedback };
