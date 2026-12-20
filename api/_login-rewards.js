const { normalizeStudyProfile } = require("./_study-profile");

const MAX_GEM_BALANCE = 1_000_000_000;
const DAILY_LOGIN_REWARD_GEMS = 5;
const PET_WELCOME_REWARD_GEMS = 10;
const DAILY_LOGIN_REWARD_HEARTS = 5;

function normalizedGems(value) {
  return Math.max(0, Math.min(MAX_GEM_BALANCE, Math.floor(Number(value) || 0)));
}

async function claimDailyLoginReward(db, uid, profileRef, fallbackProfile, day, serverTimestamp) {
  const claimRef = db.collection("studyLoginRewards").doc(`${uid}_${day}`);
  const resourcesRef = db.collection("studyResources").doc(uid);
  return db.runTransaction(async (transaction) => {
    const [claim, current, resources] = await Promise.all([
      transaction.get(claimRef),
      transaction.get(profileRef),
      transaction.get(resourcesRef)
    ]);
    const profile = normalizeStudyProfile(current.exists ? current.data() : fallbackProfile);
    if (claim.exists) {
      const hearts = Number(resources.data()?.hearts);
      return {
        claimed: false,
        gems: normalizedGems(profile.gems),
        hearts: Number.isInteger(hearts) ? Math.max(0, Math.min(DAILY_LOGIN_REWARD_HEARTS, hearts)) : null
      };
    }

    const gems = Math.min(MAX_GEM_BALANCE, normalizedGems(profile.gems) + DAILY_LOGIN_REWARD_GEMS);
    transaction.set(profileRef, normalizeStudyProfile({ ...profile, gems, updatedAt: serverTimestamp() }));
    transaction.set(resourcesRef, { hearts: DAILY_LOGIN_REWARD_HEARTS, updatedAt: serverTimestamp() });
    transaction.create(claimRef, {
      uid,
      day,
      gems: DAILY_LOGIN_REWARD_GEMS,
      hearts: DAILY_LOGIN_REWARD_HEARTS,
      createdAt: serverTimestamp()
    });
    return { claimed: true, gems, hearts: DAILY_LOGIN_REWARD_HEARTS };
  });
}

async function claimPetWelcomeReward(db, uid, profileRef, fallbackProfile, serverTimestamp) {
  const claimRef = db.collection("studyPetWelcomeRewards").doc(uid);
  return db.runTransaction(async (transaction) => {
    const [claim, currentSnapshot] = await Promise.all([
      transaction.get(claimRef),
      transaction.get(profileRef)
    ]);
    const current = normalizeStudyProfile(currentSnapshot.exists ? currentSnapshot.data() : fallbackProfile);
    if (!current.pet || current.petSelectionRewardEligible !== true
      || claim.exists || current.petSelectionRewardClaimed === true) {
      return { claimed: false, gems: normalizedGems(current.gems) };
    }

    const gems = Math.min(MAX_GEM_BALANCE, normalizedGems(current.gems) + PET_WELCOME_REWARD_GEMS);
    const updated = {
      ...current,
      gems,
      petSelectionRewardClaimed: true,
      petSelectionRewardEligible: false,
      updatedAt: serverTimestamp()
    };
    transaction.set(profileRef, normalizeStudyProfile(updated));
    transaction.create(claimRef, {
      uid,
      gems: PET_WELCOME_REWARD_GEMS,
      createdAt: serverTimestamp()
    });
    return { claimed: true, gems };
  });
}

module.exports = { claimDailyLoginReward, claimPetWelcomeReward };
