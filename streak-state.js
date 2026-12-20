(function exposeLearningStreak(global) {
  function advanceLearningStreak(state, today, addDays) {
    if (state.lastDate === today) {
      return { changed: false, shieldUsed: false };
    }

    let shieldedDay = "";
    if (state.lastDate && addDays(state.lastDate, 1) === today) {
      state.streak += 1;
    } else if (state.lastDate && addDays(state.lastDate, 2) === today && state.shields > 0) {
      shieldedDay = addDays(state.lastDate, 1);
      state.shields -= 1;
      state.streak += 1;
    } else {
      state.streak = 1;
    }

    state.longest = Math.max(state.longest, state.streak);
    state.lastDate = today;
    state.history = [...new Set([...(state.history || []), today])].slice(-60);
    state.shieldedDays = [...new Set([...(state.shieldedDays || []), ...(shieldedDay ? [shieldedDay] : [])])]
      .slice(-60);
    return { changed: true, shieldUsed: Boolean(shieldedDay), shieldedDay };
  }

  global.studyMapStreak = { advanceLearningStreak };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { advanceLearningStreak };
  }
})(typeof window !== "undefined" ? window : globalThis);
