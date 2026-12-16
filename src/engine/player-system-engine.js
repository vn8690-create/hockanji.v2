/**
 * KANJI QUEST — Milestone 5: Player System Engine (Pure, Decoupled)
 * Manages:
 *  - Idempotent Daily Quest reward claiming (1 claim per date:questId)
 *  - Idempotent Achievement Koban claiming (1 claim per achievementId)
 *  - Streak Freeze Shield purchasing (60 Koban -> +1 freeze token, max 3)
 *  - Game History ring buffer (40 most recent sessions)
 *  - Interactive SRS Review Session (6-stage SM-2-lite spaced repetition + anti-refresh XP)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.PlayerSystemEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const STREAK_FREEZE_COST = 60;
  const MAX_FREEZE_TOKENS = 3;
  const MAX_HISTORY_ENTRIES = 40;

  function getDeps(injected = {}) {
    const kq = (typeof globalThis !== 'undefined' && globalThis.KanjiQuest) || {};
    return {
      xpEngine: injected.xpEngine || kq.XPEngine,
      rewardEngine: injected.rewardEngine || kq.RewardEngine,
      reviewEngine: injected.reviewEngine || kq.ReviewEngine
    };
  }

  /**
   * Idempotent Daily Quest claim evaluation.
   * Key format: `${dateKey}:${questId}` — blocks refresh/double claiming.
   */
  function evaluateDailyQuestClaim({ dateKey, questId, dailyStats, claimedDailyQuests = [], deps: inj } = {}) {
    const deps = getDeps(inj);
    const claimKey = `${dateKey}:${questId}`;
    const claimedSet = new Set(claimedDailyQuests || []);
    if (claimedSet.has(claimKey)) {
      return { ok: false, reason: 'already_claimed', coinsEarned: 0, claimKey };
    }
    const daily = deps.rewardEngine.buildDailyQuests(dailyStats || {});
    const quest = daily.quests.find(q => q.id === questId);
    if (!quest) return { ok: false, reason: 'unknown_quest', coinsEarned: 0, claimKey };
    if (!quest.completed) return { ok: false, reason: 'not_completed', coinsEarned: 0, claimKey };

    claimedSet.add(claimKey);
    return {
      ok: true,
      reason: 'claimed',
      questId,
      claimKey,
      coinsEarned: quest.rewardCoins,
      nextClaimedDailyQuests: [...claimedSet].slice(-60)
    };
  }

  /**
   * Idempotent Achievement reward claim evaluation.
   */
  function evaluateAchievementClaim({ achievementId, snapshot, claimedAchievements = [], deps: inj } = {}) {
    const deps = getDeps(inj);
    const claimedSet = new Set(claimedAchievements || []);
    if (claimedSet.has(achievementId)) {
      return { ok: false, reason: 'already_claimed', coinsEarned: 0 };
    }
    const achs = deps.rewardEngine.evaluateAchievements(snapshot || {});
    const ach = achs.find(a => a.id === achievementId);
    if (!ach) return { ok: false, reason: 'unknown_achievement', coinsEarned: 0 };
    if (!ach.unlocked) return { ok: false, reason: 'locked', coinsEarned: 0 };

    claimedSet.add(achievementId);
    return {
      ok: true,
      reason: 'claimed',
      achievement: ach,
      coinsEarned: ach.coinReward,
      nextClaimedAchievements: [...claimedSet]
    };
  }

  /**
   * Pure Streak Freeze purchase evaluation (60 Koban -> +1 freeze token, max 3).
   */
  function evaluateStreakFreezePurchase({ currentCoins = 0, currentFreezeTokens = 0 } = {}) {
    const coins = Math.max(0, Number(currentCoins) || 0);
    const tokens = Math.max(0, Number(currentFreezeTokens) || 0);
    if (tokens >= MAX_FREEZE_TOKENS) {
      return { ok: false, reason: 'max_tokens_reached', cost: 0, nextCoins: coins, nextFreezeTokens: tokens };
    }
    if (coins < STREAK_FREEZE_COST) {
      return { ok: false, reason: 'insufficient_coins', cost: STREAK_FREEZE_COST, nextCoins: coins, nextFreezeTokens: tokens };
    }
    return {
      ok: true,
      reason: 'purchased',
      cost: STREAK_FREEZE_COST,
      nextCoins: coins - STREAK_FREEZE_COST,
      nextFreezeTokens: tokens + 1
    };
  }

  /**
   * Appends a normalized session record to gameHistory (newest first, capped at MAX_HISTORY_ENTRIES).
   */
  function appendGameHistory(existingHistory = [], entry = {}) {
    const list = Array.isArray(existingHistory) ? existingHistory : [];
    const normalized = {
      id: entry.sessionKey || `hist:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`,
      area: String(entry.area || 'kanji'),
      mode: String(entry.mode || 'practice'),
      title: String(entry.title || 'Phiên luyện tập'),
      level: String(entry.level || 'N5').toUpperCase(),
      solved: Number(entry.solved || 0),
      total: Number(entry.total || 0),
      accuracyPct: Math.max(0, Math.min(100, Math.round(Number(entry.accuracyPct ?? 0)))),
      xpEarned: Math.max(0, Number(entry.xpEarned || 0)),
      coinsEarned: Math.max(0, Number(entry.coinsEarned || 0)),
      playedAt: entry.playedAt || new Date().toISOString()
    };
    const deduped = list.filter(x => x && x.id !== normalized.id);
    return [normalized, ...deduped].slice(0, MAX_HISTORY_ENTRIES);
  }

  /**
   * Builds an interactive SRS Review deck from:
   *  1. Due `srsItems` in `kq_v2_state`
   *  2. Legacy mistakes (`legacyMistakesByLevel` & `legacyVocabWrongByLevel`, read-only!)
   *  3. Optional warm-up reinforcement cards if queue is empty (never invents fake Japanese)
   */
  function buildReviewDeck({ snapshot, fallbackCards = [], limit = 8, nowMs = Date.now(), deps: inj } = {}) {
    const deps = getDeps(inj);
    const snap = snapshot || {};
    const deck = [];
    const seenIds = new Set();

    // 1. Due SRS items (highest priority)
    const dueSrs = deps.reviewEngine.getDueItems(snap.srsItems || {}, nowMs);
    for (const item of dueSrs) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      const parts = String(item.label || item.id).split(/\s*[—–-]\s*/);
      deck.push({
        id: item.id,
        skill: item.skill || 'kanji',
        level: item.level || 'N5',
        promptFront: parts[0] || item.label || item.id,
        answerBack: parts.slice(1).join(' — ') || item.label || item.id,
        speakText: (parts[0] || '').replace(/\(.*?\)|\[.*?\]/g, '').trim(),
        stage: item.stage || 0,
        mistakeCount: item.mistakeCount || 1,
        source: 'srs_due'
      });
      if (deck.length >= limit) return deck;
    }

    // 2. Legacy mistake banks (strictly read-only ingestion!)
    for (const lvl of ['n5', 'n4', 'n3', 'n2', 'n1']) {
      const legacyWrong = snap.legacyVocabWrongByLevel?.[lvl] || [];
      for (const w of legacyWrong) {
        const key = typeof w === 'string' ? w : (w?.word || w?.id || '');
        const id = `legacy-vocab:${lvl}:${key}`;
        if (!key || seenIds.has(id)) continue;
        seenIds.add(id);
        deck.push({
          id,
          skill: 'vocab',
          level: lvl.toUpperCase(),
          promptFront: typeof w === 'string' ? w : (w.word || key),
          answerBack: typeof w === 'string' ? `Từ vựng từng sai (${lvl.toUpperCase()})` : `${w.reading || ''} — ${w.meaning || ''}`.trim(),
          speakText: typeof w === 'string' ? w : (w.word || ''),
          stage: 0,
          mistakeCount: 1,
          source: 'legacy_mistake'
        });
        if (deck.length >= limit) return deck;
      }
    }

    // 3. Reinforcement cards from verified repository data if user has 0 mistakes
    for (const c of fallbackCards || []) {
      if (!c || !c.id || seenIds.has(c.id)) continue;
      seenIds.add(c.id);
      deck.push({
        id: c.id,
        skill: c.skill || 'kanji',
        level: c.level || 'N5',
        promptFront: c.promptFront,
        answerBack: c.answerBack,
        speakText: c.speakText || c.promptFront,
        stage: snap.srsItems?.[c.id]?.stage || 0,
        mistakeCount: snap.srsItems?.[c.id]?.mistakeCount || 0,
        source: 'reinforcement'
      });
      if (deck.length >= limit) break;
    }

    return deck;
  }

  /**
   * Interactive SRS Review Session runner with flip -> grade (again / good) -> idempotent XP.
   */
  function createSrsReviewSession({ cards = [], nowMs = Date.now(), deps: inj } = {}) {
    const deps = getDeps(inj);
    if (!Array.isArray(cards) || cards.length === 0) {
      throw new Error('Chưa có thẻ ôn tập SRS hợp lệ.');
    }

    const sessionKey = deps.xpEngine.createSessionToken('srs_review', `deck-${cards.length}`, nowMs);
    let status = 'active';
    let index = 0;
    let flipped = false;
    let rememberedCount = 0;
    let forgotCount = 0;
    let combo = 0;
    let maxCombo = 0;
    let rewardClaimed = false;
    const outcomes = [];

    function getState() {
      return {
        sessionKey,
        status,
        index,
        total: cards.length,
        current: cards[index],
        flipped,
        rememberedCount,
        forgotCount,
        combo,
        maxCombo,
        outcomes: [...outcomes]
      };
    }

    function flipCard() {
      if (status !== 'active') return false;
      flipped = true;
      return true;
    }

    function gradeCurrent(remembered) {
      if (status !== 'active' || !flipped) return { ok: false, reason: 'must_flip_first' };
      const card = cards[index];
      const ok = Boolean(remembered);
      if (ok) {
        rememberedCount++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
      } else {
        forgotCount++;
        combo = 0;
      }
      const nextSched = deps.reviewEngine.scheduleNextReview(card.stage, ok, nowMs);
      outcomes.push({
        card,
        remembered: ok,
        nextStage: nextSched.stage,
        nextReviewAt: nextSched.nextReviewAt
      });

      if (index + 1 >= cards.length) {
        status = 'finished';
      } else {
        index++;
        flipped = false;
      }
      return { ok: true, finished: status === 'finished', nextSched };
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) {
        return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      }
      rewardClaimed = true;
      const accuracy = cards.length ? Math.max(0.4, rememberedCount / cards.length) : 0.4;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp,
        actionType: 'srs_review',
        accuracy,
        comboMax: maxCombo,
        sessionKey,
        completedValidly: true,
        claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      return {
        ...xpEval,
        coinsEarned,
        solved: rememberedCount,
        total: cards.length,
        rememberedCount,
        forgotCount,
        accuracyPct: Math.round((rememberedCount / cards.length) * 100),
        maxCombo,
        outcomes
      };
    }

    return { getState, flipCard, gradeCurrent, finalizeReward };
  }

  return {
    STREAK_FREEZE_COST,
    MAX_FREEZE_TOKENS,
    MAX_HISTORY_ENTRIES,
    evaluateDailyQuestClaim,
    evaluateAchievementClaim,
    evaluateStreakFreezePurchase,
    appendGameHistory,
    buildReviewDeck,
    createSrsReviewSession
  };
});
