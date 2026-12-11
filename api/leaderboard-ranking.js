function compareWeeklyEntries(left, right) {
  const leftData = left.data();
  const rightData = right.data();
  const leftPoints = Math.max(0, Number(leftData.points) || 0);
  const rightPoints = Math.max(0, Number(rightData.points) || 0);
  if (leftPoints !== rightPoints) return rightPoints - leftPoints;
  const leftTime = leftData.updatedAt?.toMillis?.() ?? 0;
  const rightTime = rightData.updatedAt?.toMillis?.() ?? 0;
  return leftTime - rightTime || left.id.localeCompare(right.id);
}

async function getWeeklyRankedEntries(entriesRef, limit) {
  try {
    return await entriesRef
      .orderBy("points", "desc")
      .orderBy("updatedAt", "asc")
      .limit(limit)
      .get();
  } catch (error) {
    const indexMissing = error.code === 9
      || error.code === "failed-precondition"
      || /requires an index|index.*(?:building|not ready)/i.test(error.message || "");
    if (!indexMissing) throw error;

    const ranked = [];
    let cursor = null;
    let boundaryPoints = null;
    const pageSize = Math.max(limit, 30);
    while (ranked.length < limit || boundaryPoints !== null) {
      let query = entriesRef.orderBy("points", "desc").limit(pageSize);
      if (cursor) query = query.startAfter(cursor);
      const page = await query.get();
      if (page.empty) break;
      for (const entry of page.docs) {
        const points = Math.max(0, Number(entry.data().points) || 0);
        if (boundaryPoints !== null && points !== boundaryPoints) {
          ranked.sort(compareWeeklyEntries);
          return { docs: ranked.slice(0, limit) };
        }
        ranked.push(entry);
      }
      cursor = page.docs[page.docs.length - 1];
      if (ranked.length >= limit && boundaryPoints === null) {
        boundaryPoints = Math.max(0, Number(ranked[limit - 1].data().points) || 0);
      }
      if (page.size < pageSize) break;
    }
    ranked.sort(compareWeeklyEntries);
    return { docs: ranked.slice(0, limit) };
  }
}

module.exports = { getWeeklyRankedEntries };
