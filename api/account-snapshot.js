function serializeFirestoreValue(value) {
  if (value === undefined) return undefined;
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.toDate === "function") {
    const date = value.toDate();
    if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
      throw new TypeError("Firestore trả về Timestamp không hợp lệ.");
    }
    return date.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeFirestoreValue(item) ?? null);
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Gặp kiểu dữ liệu Firestore chưa được hỗ trợ khi đồng bộ.");
    }
    return Object.fromEntries(Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => [key, serializeFirestoreValue(item)]));
  }
  throw new TypeError("Gặp kiểu dữ liệu không thể chuyển sang JSON khi đồng bộ.");
}

function firestoreRevision(snapshot) {
  const seconds = Number(snapshot?.updateTime?.seconds);
  const nanoseconds = Number(snapshot?.updateTime?.nanoseconds);
  if (!Number.isSafeInteger(seconds) || !Number.isInteger(nanoseconds)
    || nanoseconds < 0 || nanoseconds >= 1_000_000_000) {
    return "0";
  }
  return (BigInt(seconds) * 1_000_000_000n + BigInt(nanoseconds)).toString();
}

module.exports = { serializeFirestoreValue, firestoreRevision };
