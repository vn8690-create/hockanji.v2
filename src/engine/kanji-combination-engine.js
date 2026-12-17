/**
 * KANJI QUEST — Milestone 3.1: Kanji Combination Puzzle Engine
 * Pure gameplay engine decoupled from DOM and raw JSON files.
 * - Uses ONLY verified repository compounds (404 unique across N5–N1) & canonical Kanji data
 * - Supports 3 difficulty tiers (easy / normal / hard) across N5–N1
 * - Enforces strict per-round lock, per-session lock, and idempotent sessionKey anti-XP-farming
 * - Supports full serialize/restore for pause & page-reload resume without losing progress or double-granting XP
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiCombinationEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const DIFFICULTY_CONFIGS = Object.freeze({
    easy: {
      id: 'easy',
      label: 'Khởi động',
      subtitle: 'Từ ghép 2 chữ · 6 ô Kanji · 5 câu',
      roundCount: 5,
      minLen: 2,
      maxLen: 2,
      tilePoolSize: 6,
      maxHintsPerRound: 2,
      xpMultiplier: 1.0,
      coinBonus: 0
    },
    normal: {
      id: 'normal',
      label: 'Thử thách',
      subtitle: 'Từ ghép 2–3 chữ · 8 ô Kanji · 8 câu',
      roundCount: 8,
      minLen: 2,
      maxLen: 3,
      tilePoolSize: 8,
      maxHintsPerRound: 2,
      xpMultiplier: 1.25,
      coinBonus: 5
    },
    hard: {
      id: 'hard',
      label: 'Cao thủ',
      subtitle: 'Từ ghép 2–4 chữ · 10 ô Kanji · 10 câu',
      roundCount: 10,
      minLen: 2,
      maxLen: 4,
      tilePoolSize: 10,
      maxHintsPerRound: 1,
      xpMultiplier: 1.5,
      coinBonus: 12
    }
  });

  function getDeps(injected = {}) {
    const kq = (typeof globalThis !== 'undefined' && globalThis.KanjiQuest) || {};
    return {
      questionEngine: injected.questionEngine || kq.QuestionEngine,
      validationEngine: injected.validationEngine || kq.ValidationEngine,
      dragDropEngine: injected.dragDropEngine || kq.DragDropEngine,
      xpEngine: injected.xpEngine || kq.XPEngine,
      rewardEngine: injected.rewardEngine || kq.RewardEngine
    };
  }

  /**
   * Enriches a verified compound with real Kanji component details from canonical KanjiAdapter data.
   * Never invents readings, meanings, or example sentences.
   */
  function resolveComponentsExpansion() {
    if (typeof globalThis !== 'undefined' && globalThis.KanjiQuest && globalThis.KanjiQuest.KanjiComponentsExpansion) {
      return globalThis.KanjiQuest.KanjiComponentsExpansion;
    }
    if (typeof require === 'function') {
      try {
        return require('../content/kanji-components-expansion.js');
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  function buildComponentBreakdown(compound, canonicalKanjiByChar, hanVietMap) {
    const chars = Array.isArray(compound?.chars) ? compound.chars : [...String(compound?.word || '')];
    const compExp = resolveComponentsExpansion();
    return chars.map(ch => {
      const k = canonicalKanjiByChar && canonicalKanjiByChar.get ? canonicalKanjiByChar.get(ch) : (canonicalKanjiByChar?.[ch] || null);
      const fb = compExp ? compExp.getComponentInfo(ch) : null;
      const mappedHv = hanVietMap && hanVietMap[ch] ? String(hanVietMap[ch]).toUpperCase() : '';
      return {
        char: ch,
        kanjiId: k?.id || null,
        hanViet: k?.hanViet || fb?.hanViet || mappedHv || '',
        meaningVi: k?.meaningVi || fb?.meaningVi || '',
        onyomi: (k?.onyomi && k.onyomi.length) ? k.onyomi : (fb?.onyomi ? [...fb.onyomi] : []),
        kunyomi: (k?.kunyomi && k.kunyomi.length) ? k.kunyomi : (fb?.kunyomi ? [...fb.kunyomi] : []),
        kanjiExamples: (k?.examples || []).slice(0, 2)
      };
    });
  }

  function filterCompoundsForDifficulty(levelCompounds, difficultyId) {
    const cfg = DIFFICULTY_CONFIGS[difficultyId] || DIFFICULTY_CONFIGS.normal;
    const strict = (levelCompounds || []).filter(c =>
      c && Array.isArray(c.chars) && c.chars.length >= cfg.minLen && c.chars.length <= cfg.maxLen
    );
    if (strict.length >= Math.min(3, cfg.roundCount)) return strict;
    return (levelCompounds || []).filter(c => c && Array.isArray(c.chars) && c.chars.length >= 2 && c.chars.length <= 4);
  }

  function buildRounds({
    level = 'N5',
    difficulty = 'normal',
    levelCompounds = [],
    levelKanji = [],
    canonicalKanjiByChar = new Map(),
    hanVietMap = {},
    weakIds = [],
    focusCompoundIds = null,
    seed,
    deps: injectedDeps
  }) {
    const { questionEngine } = getDeps(injectedDeps);
    const cfg = DIFFICULTY_CONFIGS[difficulty] || DIFFICULTY_CONFIGS.normal;
    const rng = questionEngine.createRng(seed);

    let eligible = filterCompoundsForDifficulty(levelCompounds, cfg.id);
    if (Array.isArray(focusCompoundIds) && focusCompoundIds.length > 0) {
      const focusSet = new Set(focusCompoundIds);
      const focused = eligible.filter(c => focusSet.has(c.id));
      if (focused.length > 0) eligible = focused;
    }

    // Prefer compounds with example sentences slightly in normal/easy while still keeping variety
    const roundTarget = Math.min(cfg.roundCount, eligible.length);
    const picked = questionEngine.prioritizeWeak(eligible, weakIds, roundTarget, rng);

    // Build distractor Kanji character pool strictly from verified Kanji & compounds of same level
    const distractorChars = [];
    (levelKanji || []).forEach(k => { if (k?.char) distractorChars.push(k.char); });
    eligible.forEach(c => c.chars.forEach(ch => distractorChars.push(ch)));

    return picked.map((compound, idx) => {
      const requiredChars = [...compound.chars];
      const usedInTarget = new Set(requiredChars);
      const distractors = [];
      for (const ch of questionEngine.shuffle(distractorChars, rng)) {
        if (usedInTarget.has(ch) || distractors.includes(ch)) continue;
        distractors.push(ch);
        if (requiredChars.length + distractors.length >= Math.max(cfg.tilePoolSize, requiredChars.length + 3)) {
          break;
        }
      }

      const tiles = questionEngine.shuffle([...requiredChars, ...distractors], rng).map((ch, tIdx) => ({
        tileId: `c${idx}-t${tIdx}`,
        char: ch
      }));

      const components = buildComponentBreakdown(compound, canonicalKanjiByChar, hanVietMap);
      const firstHv = components.map(c => c.hanViet || '?').join(' + ');

      return {
        id: `m31:${level.toLowerCase()}:${cfg.id}:${compound.id}:${idx}`,
        type: 'kanji_combination',
        entityId: compound.id,
        level: compound.level || String(level).toUpperCase(),
        promptVi: compound.meaningVi,
        slotCount: compound.chars.length,
        targetWord: compound.word,
        targetChars: [...compound.chars],
        targetKana: compound.kana,
        targetHanViet: compound.hanViet || '',
        exampleJa: compound.exampleJa || '',
        exampleVi: compound.exampleVi || '',
        sourceRef: compound.sourceRef || '',
        components,
        tiles,
        hintStep1: compound.hanViet
          ? `Âm Hán Việt: ${compound.hanViet} (${firstHv})`
          : `Cách đọc Kana: ${compound.kana}`,
        hintStep2: `Chữ đầu tiên là 「${compound.chars[0]}」${components[0]?.hanViet ? ` (${components[0].hanViet})` : ''}`
      };
    });
  }

  /**
   * Creates a stateful, serializable Kanji Combination game session with strict double-claim protection.
   */
  function createGameSession(options = {}) {
    const deps = getDeps(options.deps);
    const level = String(options.level || 'N5').toUpperCase();
    const difficulty = DIFFICULTY_CONFIGS[options.difficulty] ? options.difficulty : 'normal';
    const diffCfg = DIFFICULTY_CONFIGS[difficulty];
    const allVerifiedCompounds = Array.isArray(options.allVerifiedCompounds) ? options.allVerifiedCompounds : [];

    const rounds = Array.isArray(options.restored?.rounds)
      ? options.restored.rounds
      : buildRounds({
          level,
          difficulty,
          levelCompounds: options.levelCompounds || [],
          levelKanji: options.levelKanji || [],
          canonicalKanjiByChar: options.canonicalKanjiByChar,
          hanVietMap: options.hanVietMap,
          weakIds: options.weakIds || [],
          focusCompoundIds: options.focusCompoundIds || null,
          seed: options.seed,
          deps
        });

    if (rounds.length === 0) {
      throw new Error(`Không có từ ghép xác minh phù hợp cho cấp độ ${level}.`);
    }

    const sessionKey = options.restored?.sessionKey ||
      deps.xpEngine.createSessionToken('kanji_combination', `${level}-${difficulty}`);

    let status = options.restored?.status || 'active'; // 'active' | 'finished'
    let roundIndex = Math.min(rounds.length - 1, Math.max(0, Number(options.restored?.roundIndex) || 0));
    let startedAt = Number(options.restored?.startedAt) || Date.now();
    let completedAt = options.restored?.completedAt || null;

    let solvedFirstTry = Number(options.restored?.solvedFirstTry) || 0;
    let solvedTotal = Number(options.restored?.solvedTotal) || 0;
    let wrongAttemptsTotal = Number(options.restored?.wrongAttemptsTotal) || 0;
    let hintsUsedTotal = Number(options.restored?.hintsUsedTotal) || 0;
    let combo = Number(options.restored?.combo) || 0;
    let maxCombo = Number(options.restored?.maxCombo) || 0;

    let roundLocked = Boolean(options.restored?.roundLocked);
    let roundWrongCount = Number(options.restored?.roundWrongCount) || 0;
    let roundHintLevel = Number(options.restored?.roundHintLevel) || 0;
    let roundFeedback = options.restored?.roundFeedback || null;
    let roundResults = Array.isArray(options.restored?.roundResults) ? [...options.restored.roundResults] : [];
    let rewardClaimed = Boolean(options.restored?.rewardClaimed);
    let finalReward = options.restored?.finalReward || null;

    let slotSession = createSlotsForRound(rounds[roundIndex], options.restored?.placedTileIds);

    function createSlotsForRound(round, restoredTileIds) {
      const s = deps.dragDropEngine.createSlotSession({
        slotCount: round.slotCount,
        tiles: round.tiles
      });
      if (Array.isArray(restoredTileIds)) {
        restoredTileIds.forEach((tid, idx) => {
          if (tid) s.placeTileInSlot(tid, idx);
        });
      }
      return s;
    }

    function getCurrentRound() {
      return rounds[roundIndex];
    }

    function getState() {
      const round = getCurrentRound();
      return {
        sessionKey,
        level,
        difficulty,
        difficultyConfig: diffCfg,
        status,
        roundIndex,
        totalRounds: rounds.length,
        currentRound: round,
        slotState: slotSession.getState(),
        roundLocked,
        roundWrongCount,
        roundHintLevel,
        maxHintsForRound: diffCfg.maxHintsPerRound,
        roundFeedback,
        combo,
        maxCombo,
        solvedTotal,
        solvedFirstTry,
        wrongAttemptsTotal,
        hintsUsedTotal,
        roundResults: [...roundResults],
        rewardClaimed,
        finalReward,
        startedAt,
        completedAt
      };
    }

    function tapTile(tileId) {
      if (status !== 'active' || roundLocked) return { action: 'locked' };
      roundFeedback = null;
      return slotSession.tapTile(tileId);
    }

    function tapSlot(slotIndex) {
      if (status !== 'active' || roundLocked) return { action: 'locked' };
      roundFeedback = null;
      return slotSession.tapSlot(slotIndex);
    }

    function dropTileInSlot(tileId, slotIndex) {
      if (status !== 'active' || roundLocked) return false;
      roundFeedback = null;
      return slotSession.placeTileInSlot(tileId, slotIndex);
    }

    function undoLastSlot() {
      if (status !== 'active' || roundLocked) return false;
      roundFeedback = null;
      return slotSession.undoLast();
    }

    function clearSlots() {
      if (status !== 'active' || roundLocked) return;
      roundFeedback = null;
      slotSession.clearAll();
    }

    function handleKeydown(event) {
      if (status !== 'active' || roundLocked) return;
      slotSession.handleKeydown(event);
    }

    function useHint() {
      if (status !== 'active' || roundLocked) return { used: false, reason: 'locked' };
      if (roundHintLevel >= diffCfg.maxHintsPerRound) {
        return { used: false, reason: 'hint_limit_reached', hintLevel: roundHintLevel };
      }
      roundHintLevel++;
      hintsUsedTotal++;

      const round = getCurrentRound();
      // Step 2 hint automatically places the verified first Kanji character into slot 0
      if (roundHintLevel >= 2) {
        const firstTile = round.tiles.find(t => t.char === round.targetChars[0]);
        if (firstTile) {
          slotSession.placeTileInSlot(firstTile.tileId, 0);
        }
      }

      return {
        used: true,
        hintLevel: roundHintLevel,
        text: roundHintLevel === 1 ? round.hintStep1 : `${round.hintStep1} · ${round.hintStep2}`
      };
    }

    /**
     * Checks current slots against ValidationEngine.
     * Protected by `roundLocked` so rapid double-clicks can NEVER double-score a round.
     */
    function submitAnswer() {
      if (status !== 'active') return { status: 'session_finished', locked: true };
      if (roundLocked) return { status: 'already_resolved', locked: true, feedback: roundFeedback };

      const round = getCurrentRound();
      const placed = slotSession.getState().values;
      const result = deps.validationEngine.validateCombination(round, placed, allVerifiedCompounds);
      roundFeedback = result;

      if (result.status === 'incomplete') {
        return result;
      }

      if (result.isCorrect) {
        roundLocked = true;
        solvedTotal++;
        const isCleanSolve = roundWrongCount === 0 && roundHintLevel === 0;
        if (isCleanSolve) solvedFirstTry++;
        combo = roundWrongCount === 0 ? combo + 1 : 1;
        if (combo > maxCombo) maxCombo = combo;

        roundResults.push({
          roundIndex,
          entityId: round.entityId,
          word: round.targetWord,
          kana: round.targetKana,
          hanViet: round.targetHanViet,
          meaningVi: round.promptVi,
          solved: true,
          revealed: false,
          wrongAttempts: roundWrongCount,
          hintsUsed: roundHintLevel
        });
        return result;
      }

      // Alternative valid Japanese compound: helpful hint without harsh combo reset
      if (result.status === 'valid_other_word') {
        return result;
      }

      // Wrong combination
      roundWrongCount++;
      wrongAttemptsTotal++;
      combo = 0;
      return result;
    }

    /**
     * Allows a stuck player to reveal the verified answer and learn from it (0 score credit).
     */
    function revealAnswerAndSkip() {
      if (status !== 'active' || roundLocked) return { status: 'locked' };
      const round = getCurrentRound();
      roundLocked = true;
      combo = 0;

      // Auto-fill slots with target characters so user sees exact formation
      slotSession.clearAll();
      const usedIds = new Set();
      round.targetChars.forEach((ch, sIdx) => {
        const tile = round.tiles.find(t => t.char === ch && !usedIds.has(t.tileId));
        if (tile) {
          usedIds.add(tile.tileId);
          slotSession.placeTileInSlot(tile.tileId, sIdx);
        }
      });

      roundFeedback = {
        isCorrect: false,
        status: 'revealed',
        entityId: round.entityId,
        expected: round.targetWord,
        explanation: `Đáp án đúng là ${round.targetWord}（${round.targetKana}）${round.targetHanViet ? ` [${round.targetHanViet}]` : ''} — "${round.promptVi}". Từ này đã được đưa vào lịch ôn SRS!`
      };

      roundResults.push({
        roundIndex,
        entityId: round.entityId,
        word: round.targetWord,
        kana: round.targetKana,
        hanViet: round.targetHanViet,
        meaningVi: round.promptVi,
        solved: false,
        revealed: true,
        wrongAttempts: roundWrongCount + 1,
        hintsUsed: roundHintLevel
      });
      return roundFeedback;
    }

    function nextRound() {
      if (status !== 'active' || !roundLocked) return { moved: false, finished: status === 'finished' };
      if (roundIndex + 1 >= rounds.length) {
        status = 'finished';
        completedAt = Date.now();
        return { moved: false, finished: true };
      }
      roundIndex++;
      roundLocked = false;
      roundWrongCount = 0;
      roundHintLevel = 0;
      roundFeedback = null;
      slotSession = createSlotsForRound(rounds[roundIndex]);
      return { moved: true, finished: false, roundIndex };
    }

    /**
     * Computes final summary & idempotently evaluates XP/Coins.
     * Calling multiple times (rapid click OR after page reload with same sessionKey) returns grantedXp = 0!
     */
    function finalizeAndComputeReward({ currentTotalXp = 0, claimedSessionKeys = [], sameTargetCountToday = 0 } = {}) {
      if (status !== 'finished') {
        return { ready: false, grantedXp: 0, coinsEarned: 0, reason: 'session_not_finished' };
      }

      if (rewardClaimed && finalReward) {
        return {
          ...finalReward,
          grantedXp: 0,
          coinsEarned: 0,
          duplicateBlocked: true,
          reason: 'already_claimed_in_session'
        };
      }

      const accuracy = rounds.length > 0 ? solvedTotal / rounds.length : 0;
      const accuracyPct = Math.round(accuracy * 100);
      const stars = accuracyPct >= 90 ? 3 : (accuracyPct >= 65 ? 2 : (solvedTotal > 0 ? 1 : 0));
      const durationSec = Math.max(1, Math.round(((completedAt || Date.now()) - startedAt) / 1000));

      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp,
        actionType: 'kanji_combination',
        accuracy,
        comboMax: maxCombo,
        sessionKey,
        completedValidly: true,
        claimedSessionKeys,
        sameTargetCountToday
      });

      const scaledXp = xpEval.grantedXp > 0
        ? Math.max(2, Math.round(xpEval.grantedXp * diffCfg.xpMultiplier))
        : 0;
      const coinsEarned = scaledXp > 0
        ? deps.rewardEngine.calculateCoinsForSession(scaledXp, accuracy) + (stars >= 2 ? diffCfg.coinBonus : 0)
        : 0;

      const beforeLv = deps.xpEngine.computeLevelState(currentTotalXp);
      const afterLv = deps.xpEngine.computeLevelState(beforeLv.totalXp + scaledXp);

      const summary = {
        ready: true,
        sessionKey,
        level,
        difficulty,
        totalRounds: rounds.length,
        solvedTotal,
        solvedFirstTry,
        wrongAttemptsTotal,
        hintsUsedTotal,
        accuracy,
        accuracyPct,
        stars,
        maxCombo,
        durationSec,
        grantedXp: scaledXp,
        coinsEarned,
        leveledUp: afterLv.level > beforeLv.level,
        beforeLevel: beforeLv.level,
        afterLevel: afterLv.level,
        newTotalXp: afterLv.totalXp,
        nextClaimedKeys: xpEval.nextClaimedKeys,
        reason: xpEval.reason,
        duplicateBlocked: xpEval.reason === 'duplicate_session_refresh_blocked',
        missedCompoundIds: roundResults.filter(r => !r.solved || r.wrongAttempts > 0).map(r => r.entityId),
        masteredCompoundIds: roundResults.filter(r => r.solved && r.wrongAttempts === 0).map(r => r.entityId),
        roundResults: [...roundResults]
      };

      rewardClaimed = true;
      finalReward = summary;
      return summary;
    }

    function serialize() {
      const placedTileIds = slotSession.getState().slots.map(s => (s.tile ? s.tile.tileId : null));
      return {
        version: 1,
        sessionKey,
        level,
        difficulty,
        status,
        roundIndex,
        startedAt,
        completedAt,
        solvedFirstTry,
        solvedTotal,
        wrongAttemptsTotal,
        hintsUsedTotal,
        combo,
        maxCombo,
        roundLocked,
        roundWrongCount,
        roundHintLevel,
        roundFeedback,
        roundResults,
        rewardClaimed,
        finalReward,
        placedTileIds,
        rounds
      };
    }

    return {
      getState,
      tapTile,
      tapSlot,
      dropTileInSlot,
      undoLastSlot,
      clearSlots,
      handleKeydown,
      useHint,
      submitAnswer,
      revealAnswerAndSkip,
      nextRound,
      finalizeAndComputeReward,
      serialize
    };
  }

  /**
   * Pure reducer updating persistent Kanji Combination statistics (stored in kq_v2_state.combinationStats).
   */
  function recordCombinationStats(prevStats, summary, nowMs = Date.now()) {
    const base = {
      sessionsCompleted: 0,
      totalSolved: 0,
      totalRounds: 0,
      bestAccuracyPct: 0,
      bestCombo: 0,
      highDifficultyClearCount: 0,
      masteredIds: [],
      byLevel: {},
      recentHistory: []
    };
    const prev = prevStats && typeof prevStats === 'object' ? prevStats : base;
    if (!summary || !summary.ready || summary.duplicateBlocked) return { ...base, ...prev };

    const lvl = summary.level;
    const prevLvl = prev.byLevel?.[lvl] || { sessions: 0, solved: 0, rounds: 0, bestAccuracyPct: 0, masteredIds: [] };
    const lvlMastered = new Set([...(prevLvl.masteredIds || []), ...(summary.masteredCompoundIds || [])]);
    const globalMastered = new Set([...(prev.masteredIds || []), ...(summary.masteredCompoundIds || [])]);

    const highDiffClear = (summary.difficulty === 'normal' || summary.difficulty === 'hard') && summary.accuracyPct >= 90 ? 1 : 0;

    return {
      sessionsCompleted: (prev.sessionsCompleted || 0) + 1,
      totalSolved: (prev.totalSolved || 0) + summary.solvedTotal,
      totalRounds: (prev.totalRounds || 0) + summary.totalRounds,
      bestAccuracyPct: Math.max(prev.bestAccuracyPct || 0, summary.accuracyPct),
      bestCombo: Math.max(prev.bestCombo || 0, summary.maxCombo),
      highDifficultyClearCount: (prev.highDifficultyClearCount || 0) + highDiffClear,
      masteredIds: [...globalMastered],
      byLevel: {
        ...(prev.byLevel || {}),
        [lvl]: {
          sessions: prevLvl.sessions + 1,
          solved: prevLvl.solved + summary.solvedTotal,
          rounds: prevLvl.rounds + summary.totalRounds,
          bestAccuracyPct: Math.max(prevLvl.bestAccuracyPct, summary.accuracyPct),
          masteredIds: [...lvlMastered]
        }
      },
      recentHistory: [
        {
          at: nowMs,
          level: lvl,
          difficulty: summary.difficulty,
          solved: summary.solvedTotal,
          total: summary.totalRounds,
          accuracyPct: summary.accuracyPct,
          stars: summary.stars,
          xp: summary.grantedXp,
          coins: summary.coinsEarned
        },
        ...(prev.recentHistory || [])
      ].slice(0, 15)
    };
  }

  return {
    DIFFICULTY_CONFIGS,
    buildComponentBreakdown,
    filterCompoundsForDifficulty,
    buildRounds,
    createGameSession,
    recordCombinationStats
  };
});
