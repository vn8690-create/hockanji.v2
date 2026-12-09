/**
 * KANJI QUEST — XP & Level Progression Engine (Game Engine Module 4)
 * - Level curve: xpForLevel(L) = 100 * L + 25 * L * (L - 1)
 * - Anti-refresh XP farming guard via session idempotency keys
 * - Diminishing returns for replaying the same lesson/session in the same day
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.XPEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const BASE_XP_BY_ACTION = Object.freeze({
    kanji_combination: 25,
    radical_puzzle: 25,
    kanji_reading: 20,
    kanji_memory: 20,
    kanji_writing: 25,
    kanji_battle: 40,
    vocab_game: 20,
    grammar_game: 25,
    reading_lesson: 35,
    srs_review: 30,
    jlpt_mock_complete: 120
  });

  const TITLES_BY_TIER = Object.freeze([
    { minLevel: 1, title: 'Tân Binh Hoa Anh Đào' },
    { minLevel: 5, title: 'Lữ Khách Kyoto' },
    { minLevel: 10, title: 'Học Giả Chữ Hán' },
    { minLevel: 18, title: 'Kiếm Sĩ Ngữ Pháp' },
    { minLevel: 28, title: 'Hiền Giả Phú Sĩ' },
    { minLevel: 40, title: 'Đại Tông Sư JLPT' }
  ]);

  function xpRequiredForNextLevel(level) {
    const lv = Math.max(1, Math.floor(level));
    return 100 * lv + 25 * lv * (lv - 1);
  }

  function computeLevelState(totalXp) {
    const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
    let level = 1;
    let remaining = safeXp;

    while (level < 99) {
      const needed = xpRequiredForNextLevel(level);
      if (remaining < needed) break;
      remaining -= needed;
      level++;
    }

    const nextLevelXp = xpRequiredForNextLevel(level);
    const percent = Math.min(100, Math.round((remaining / nextLevelXp) * 100));
    let title = TITLES_BY_TIER[0].title;
    for (const tier of TITLES_BY_TIER) {
      if (level >= tier.minLevel) title = tier.title;
    }

    return {
      totalXp: safeXp,
      level,
      title,
      currentLevelXp: remaining,
      nextLevelXp,
      xpToNext: nextLevelXp - remaining,
      percent
    };
  }

  function createSessionToken(actionType, targetId, now = Date.now()) {
    const rand = Math.floor(Math.random() * 1e9).toString(36);
    return `sess:${actionType}:${targetId || 'any'}:${now}:${rand}`;
  }

  /**
   * Pure XP award evaluation enforcing anti-refresh idempotency and diminishing returns.
   * Mutates nothing; returns { grantedXp, reason, leveledUp, newTotalXp, nextClaimedKeys }.
   */
  function evaluateAward(params) {
    const {
      currentTotalXp = 0,
      actionType = 'vocab_game',
      accuracy = 1,
      comboMax = 0,
      sessionKey = '',
      completedValidly = false,
      claimedSessionKeys = [],
      sameTargetCountToday = 0
    } = params || {};

    if (!completedValidly || !sessionKey) {
      return {
        grantedXp: 0,
        reason: 'invalid_action',
        leveledUp: false,
        newTotalXp: currentTotalXp,
        nextClaimedKeys: [...claimedSessionKeys]
      };
    }

    const claimedSet = new Set(claimedSessionKeys);
    if (claimedSet.has(sessionKey)) {
      return {
        grantedXp: 0,
        reason: 'duplicate_session_refresh_blocked',
        leveledUp: false,
        newTotalXp: currentTotalXp,
        nextClaimedKeys: [...claimedSessionKeys]
      };
    }

    const base = BASE_XP_BY_ACTION[actionType] || 15;
    const clampedAcc = Math.max(0, Math.min(1, Number(accuracy) || 0));
    if (clampedAcc <= 0) {
      return {
        grantedXp: 0,
        reason: 'zero_accuracy',
        leveledUp: false,
        newTotalXp: currentTotalXp,
        nextClaimedKeys: [...claimedSessionKeys]
      };
    }

    const comboBonus = Math.min(15, Math.floor(Math.max(0, Number(comboMax) || 0) / 2) * 3);
    let multiplier = 1;
    if (sameTargetCountToday === 1) multiplier = 0.35;
    else if (sameTargetCountToday >= 2) multiplier = 0.15;

    const grantedXp = Math.max(2, Math.round((base * clampedAcc + comboBonus) * multiplier));
    const before = computeLevelState(currentTotalXp);
    const newTotalXp = before.totalXp + grantedXp;
    const after = computeLevelState(newTotalXp);

    const nextClaimedKeys = [...claimedSessionKeys, sessionKey].slice(-200);

    return {
      grantedXp,
      reason: multiplier < 1 ? 'granted_diminished_replay' : 'granted',
      leveledUp: after.level > before.level,
      beforeLevel: before.level,
      afterLevel: after.level,
      newTotalXp,
      nextClaimedKeys
    };
  }

  return {
    BASE_XP_BY_ACTION,
    xpRequiredForNextLevel,
    computeLevelState,
    createSessionToken,
    evaluateAward
  };
});
