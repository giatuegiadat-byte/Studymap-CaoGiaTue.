const PROFILE_FIELDS = new Set([
  "displayName",
  "grade",
  "avatar",
  "pet",
  "gems",
  "points",
  "owned",
  "petSelectionRewardEligible",
  "petSelectionRewardClaimed",
  "frame",
  "ownedFrames",
  "createdAt",
  "updatedAt",
  "displayNameModerationVersion"
]);

function finiteInteger(value, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  const number = Number(value);
  return Number.isFinite(number)
    ? Math.max(minimum, Math.min(maximum, Math.floor(number)))
    : minimum;
}

function boundedStringList(value, maximumItems, maximumLength) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value
    .filter((item) => typeof item === "string" && item.length > 0)
    .map((item) => item.slice(0, maximumLength)))].slice(0, maximumItems);
}

function normalizePetCopies(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([pet, copies]) => /^[a-z0-9-]{1,60}$/.test(pet) && Number.isInteger(Number(copies)) && Number(copies) > 0)
    .map(([pet, copies]) => [pet, finiteInteger(copies, 1, 1_000_000_000)]));
}

function normalizeStudyProfile(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const owned = boundedStringList(source.owned, 100, 100);
  const profile = {
    displayName: typeof source.displayName === "string" ? source.displayName.slice(0, 40) : "Học sinh StudyMap",
    grade: ["6", "7", "8", "9"].includes(String(source.grade)) ? String(source.grade) : "6",
    avatar: typeof source.avatar === "string" ? source.avatar.slice(0, 40) : "default",
    pet: typeof source.pet === "string" ? source.pet.slice(0, 40) : "",
    gems: finiteInteger(source.gems, 0, 1_000_000_000),
    points: finiteInteger(source.points),
    owned: owned.length ? owned : ["default"],
    frame: source.frame === "rainbow" ? "rainbow" : "",
    ownedFrames: boundedStringList(source.ownedFrames, 20, 40),
    displayNameModerationVersion: finiteInteger(source.displayNameModerationVersion)
  };

  if (typeof source.petSelectionRewardEligible === "boolean") {
    profile.petSelectionRewardEligible = source.petSelectionRewardEligible;
  }
  const petCopies = normalizePetCopies(source.petCopies);
  if (Object.keys(petCopies).length) profile.petCopies = petCopies;
  if (typeof source.petSelectionRewardClaimed === "boolean") {
    profile.petSelectionRewardClaimed = source.petSelectionRewardClaimed;
  }
  if (Object.hasOwn(source, "createdAt")) profile.createdAt = source.createdAt;
  if (Object.hasOwn(source, "updatedAt")) profile.updatedAt = source.updatedAt;
  return profile;
}

function needsStudyProfileCompaction(value) {
  try {
    return JSON.stringify(value) !== JSON.stringify(normalizeStudyProfile(value));
  } catch {
    return true;
  }
}

module.exports = { needsStudyProfileCompaction, normalizeStudyProfile };