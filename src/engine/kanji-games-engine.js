/**
 * KANJI QUEST — Milestone 3.2, 3.3, 3.4 & 3.6 Pure Game Engines
 *  - M3.2 Radical Puzzle Engine (strictly verified KanjiVG + 214 Kangxi data ONLY)
 *  - M3.3 Kanji Reading Engine (Onyomi / Kunyomi / Mixed, zero "None" leaks)
 *  - M3.4 Kanji Memory Engine (Kanji↔HanViet, Kanji↔Meaning, Kanji↔Reading)
 *  - M3.6 Kanji Battle RPG Engine (5 JLPT Region Bosses, HP, Combo Crits, Shield 50/50, Heal)
 * All engines enforce per-round locks and idempotent sessionKey anti-XP-farming.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiGamesEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const REGION_BOSSES = Object.freeze({
    N5: { id: 'boss-n5', name: 'Hồ Ly Hoa Anh Đào', nameJa: '桜狐の精', emoji: '🦊', maxHp: 100, title: 'Thủ vệ Làng Hoa Anh Đào' },
    N4: { id: 'boss-n4', name: 'Tengu Phố Cổ Kyoto', nameJa: '古都の天狗', emoji: '👺', maxHp: 120, title: 'Thủ vệ Cổng Torii Kyoto' },
    N3: { id: 'boss-n3', name: 'Long Vương Cảng Biển', nameJa: '青海の龍王', emoji: '🐉', maxHp: 140, title: 'Thủ vệ Cảng Yokohama' },
    N2: { id: 'boss-n2', name: 'Thần Núi Phú Sĩ', nameJa: '富士の守護神', emoji: '🦅', maxHp: 160, title: 'Thủ vệ Đỉnh Phú Sĩ' },
    N1: { id: 'boss-n1', name: 'Tướng Quân Ánh Trăng', nameJa: '月光の将軍', emoji: '⚔️', maxHp: 180, title: 'Đại Thủ Vệ Hoàng Thành' }
  });

  function getDeps(injected = {}) {
    const kq = (typeof globalThis !== 'undefined' && globalThis.KanjiQuest) || {};
    return {
      questionEngine: injected.questionEngine || kq.QuestionEngine,
      validationEngine: injected.validationEngine || kq.ValidationEngine,
      dragDropEngine: injected.dragDropEngine || kq.DragDropEngine,
      xpEngine: injected.xpEngine || kq.XPEngine,
      rewardEngine: injected.rewardEngine || kq.RewardEngine,
      verifiedRadicals: injected.verifiedRadicals || kq.VerifiedRadicals
    };
  }

  /* =========================================================================
   * M3.2 — RADICAL PUZZLE ENGINE (STRICT VERIFIED KANJIVG DATA ONLY)
   * ========================================================================= */
  function createRadicalSession({ level = 'N5', kanjiItems = [], count = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const vr = deps.verifiedRadicals;
    const rng = deps.questionEngine.createRng(seed);

    const verifiedPool = (kanjiItems || [])
      .map(k => {
        const rad = vr ? vr.getForKanji(k.char) : null;
        return rad ? { kanji: k, radical: rad } : null;
      })
      .filter(Boolean);

    if (verifiedPool.length === 0) {
      throw new Error(`Chưa có dữ liệu bộ thủ đã xác minh cho cấp độ ${level}.`);
    }

    const picked = deps.questionEngine.shuffle(verifiedPool, rng).slice(0, Math.min(count, verifiedPool.length));
    const allParts = verifiedPool.flatMap(x => x.radical.parts);

    const rounds = picked.map((entry, idx) => {
      const targetParts = entry.radical.parts;
      const targetGlyphs = targetParts.map(p => p.glyph);
      const distractors = [];
      for (const cand of deps.questionEngine.shuffle(allParts, rng)) {
        if (targetGlyphs.includes(cand.glyph) || distractors.some(d => d.glyph === cand.glyph)) continue;
        distractors.push(cand);
        if (distractors.length >= 4) break;
      }

      const tiles = deps.questionEngine.shuffle([...targetParts, ...distractors], rng).map((p, tIdx) => ({
        tileId: `rad-${idx}-${tIdx}`,
        char: p.glyph,
        meaningVi: p.meaningVi,
        isRadical: Boolean(p.isRadical)
      }));

      return {
        id: `radq:${level.toLowerCase()}:${entry.kanji.id}:${idx}`,
        entityId: entry.kanji.id,
        level: String(level).toUpperCase(),
        targetChar: entry.kanji.char,
        hanViet: entry.kanji.hanViet,
        meaningVi: entry.kanji.meaningVi,
        onyomi: entry.kanji.onyomi,
        kunyomi: entry.kanji.kunyomi,
        layout: entry.radical.layout,
        layoutLabel: entry.radical.layoutLabel,
        source: entry.radical.source,
        targetParts,
        tiles
      };
    });

    const sessionKey = deps.xpEngine.createSessionToken('radical_puzzle', `${level}`);
    let status = 'active';
    let roundIndex = 0;
    let solved = 0;
    let combo = 0;
    let maxCombo = 0;
    let roundLocked = false;
    let hintUsed = false;
    let feedback = null;
    let rewardClaimed = false;
    let slotSession = deps.dragDropEngine.createSlotSession({ slotCount: 2, tiles: rounds[0].tiles });
    const roundResults = [];

    function getState() {
      return {
        sessionKey, level: String(level).toUpperCase(), status, roundIndex, totalRounds: rounds.length,
        currentRound: rounds[roundIndex], slotState: slotSession.getState(),
        roundLocked, hintUsed, feedback, solved, combo, maxCombo, rewardClaimed, roundResults: [...roundResults]
      };
    }

    function tapTile(tileId) { if (status !== 'active' || roundLocked) return; feedback = null; return slotSession.tapTile(tileId); }
    function tapSlot(idx) { if (status !== 'active' || roundLocked) return; feedback = null; return slotSession.tapSlot(idx); }
    function dropTile(tileId, idx) { if (status !== 'active' || roundLocked) return; feedback = null; return slotSession.placeTileInSlot(tileId, idx); }
    function clearSlots() { if (status !== 'active' || roundLocked) return; feedback = null; slotSession.clearAll(); }
    function useHint() {
      if (status !== 'active' || roundLocked) return;
      hintUsed = true;
      const r = rounds[roundIndex];
      const firstTile = r.tiles.find(t => t.char === r.targetParts[0].glyph);
      if (firstTile) slotSession.placeTileInSlot(firstTile.tileId, 0);
    }

    function submitAnswer() {
      if (status !== 'active' || roundLocked) return { status: 'locked' };
      const r = rounds[roundIndex];
      const vals = slotSession.getState().values;
      if (vals.some(v => !v)) {
        feedback = { isCorrect: false, status: 'incomplete', explanation: 'Hãy đặt đủ 2 bộ thủ vào đúng vị trí bố cục.' };
        return feedback;
      }
      const exactOrder = vals[0] === r.targetParts[0].glyph && vals[1] === r.targetParts[1].glyph;
      const swappedOrder = vals[0] === r.targetParts[1].glyph && vals[1] === r.targetParts[0].glyph;
      if (exactOrder) {
        roundLocked = true;
        solved++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
        feedback = {
          isCorrect: true,
          status: 'correct',
          explanation: `Chính xác! ${r.targetParts[0].glyph} (${r.targetParts[0].meaningVi}) + ${r.targetParts[1].glyph} (${r.targetParts[1].meaningVi}) → ${r.targetChar}${r.hanViet ? ` [${r.hanViet}]` : ''}: ${r.meaningVi}.`
        };
        roundResults.push({ entityId: r.entityId, char: r.targetChar, solved: true });
        return feedback;
      }
      combo = 0;
      feedback = {
        isCorrect: false,
        status: 'wrong',
        explanation: swappedOrder
          ? `Bạn chọn đúng 2 thành phần nhưng bị ngược vị trí (${r.layoutLabel})! Hãy đổi vị trí 2 ô.`
          : `Chưa đúng bộ thủ cho 「${r.hanViet || r.meaningVi}」. Chạm vào mảnh bộ thủ hoặc bấm Gợi ý để xem nghĩa thành phần.`
      };
      return feedback;
    }

    function revealAndSkip() {
      if (status !== 'active' || roundLocked) return;
      const r = rounds[roundIndex];
      roundLocked = true;
      combo = 0;
      slotSession.clearAll();
      r.targetParts.forEach((p, i) => {
        const t = r.tiles.find(x => x.char === p.glyph);
        if (t) slotSession.placeTileInSlot(t.tileId, i);
      });
      feedback = {
        isCorrect: false,
        status: 'revealed',
        explanation: `Đáp án chuẩn (${r.source}): ${r.targetParts[0].glyph} (${r.targetParts[0].meaningVi}) + ${r.targetParts[1].glyph} (${r.targetParts[1].meaningVi}) → ${r.targetChar} (${r.meaningVi}).`
      };
      roundResults.push({ entityId: r.entityId, char: r.targetChar, solved: false });
    }

    function nextRound() {
      if (status !== 'active' || !roundLocked) return { finished: status === 'finished' };
      if (roundIndex + 1 >= rounds.length) { status = 'finished'; return { finished: true }; }
      roundIndex++;
      roundLocked = false;
      hintUsed = false;
      feedback = null;
      slotSession = deps.dragDropEngine.createSlotSession({ slotCount: 2, tiles: rounds[roundIndex].tiles });
      return { finished: false };
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const accuracy = rounds.length ? solved / rounds.length : 0;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'radical_puzzle', accuracy, comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      return {
        ...xpEval, coinsEarned, solved, totalRounds: rounds.length,
        accuracyPct: Math.round(accuracy * 100), maxCombo, roundResults
      };
    }

    return { getState, tapTile, tapSlot, dropTile, clearSlots, useHint, submitAnswer, revealAndSkip, nextRound, finalizeReward };
  }

  /* =========================================================================
   * M3.3 — KANJI READING ENGINE (ONYOMI / KUNYOMI / MIXED)
   * ========================================================================= */
  function createReadingSession({ level = 'N5', mode = 'mixed', kanjiItems = [], count = 8, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);
    const filtered = (kanjiItems || []).filter(k => {
      if (mode === 'onyomi') return k.onyomi && k.onyomi.length > 0;
      if (mode === 'kunyomi') return k.kunyomi && k.kunyomi.length > 0;
      return (k.onyomi && k.onyomi.length > 0) || (k.kunyomi && k.kunyomi.length > 0);
    });
    const picked = deps.questionEngine.shuffle(filtered, rng).slice(0, Math.min(count, filtered.length));
    const allOn = filtered.flatMap(k => k.onyomi || []);
    const allKun = filtered.flatMap(k => k.kunyomi || []);

    const questions = picked.map((k, idx) => {
      const hasOn = k.onyomi.length > 0;
      const hasKun = k.kunyomi.length > 0;
      const kind = mode === 'onyomi' ? 'onyomi'
        : mode === 'kunyomi' ? 'kunyomi'
        : (hasOn && hasKun ? (rng() < 0.5 ? 'onyomi' : 'kunyomi') : (hasOn ? 'onyomi' : 'kunyomi'));
      const validAnswers = kind === 'onyomi' ? k.onyomi : k.kunyomi;
      const correct = validAnswers[0];
      const pool = (kind === 'onyomi' ? allOn : allKun).filter(r => !validAnswers.includes(r));
      const built = deps.questionEngine.buildUniqueOptions(correct, pool, 4, rng);
      return {
        id: `readq:${level}:${k.id}:${kind}:${idx}`,
        type: 'kanji_reading',
        entityId: k.id,
        level: String(level).toUpperCase(),
        kanji: k.char,
        readingKind: kind,
        promptLabel: kind === 'onyomi' ? 'Chọn âm ONYOMI (Hán Nhật)' : 'Chọn âm KUNYOMI (Thuần Nhật)',
        hanViet: k.hanViet,
        meaningVi: k.meaningVi,
        allOnyomi: k.onyomi,
        allKunyomi: k.kunyomi,
        examples: k.examples || [],
        options: built.options,
        answerIndex: built.answerIndex
      };
    });

    const sessionKey = deps.xpEngine.createSessionToken('kanji_reading', `${level}-${mode}`);
    let status = 'active';
    let index = 0;
    let correctCount = 0;
    let combo = 0;
    let maxCombo = 0;
    let locked = false;
    let selectedOption = null;
    let feedback = null;
    let rewardClaimed = false;
    const roundResults = [];

    function getState() {
      return {
        sessionKey, level: String(level).toUpperCase(), mode, status, index, total: questions.length,
        current: questions[index], locked, selectedOption, feedback, correctCount, combo, maxCombo, roundResults: [...roundResults]
      };
    }

    function selectOption(optIdx) {
      if (status !== 'active' || locked) return { status: 'locked' };
      locked = true;
      selectedOption = optIdx;
      const q = questions[index];
      const res = deps.validationEngine.validateMcq(q, optIdx);
      feedback = res;
      if (res.isCorrect) {
        correctCount++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
      } else {
        combo = 0;
      }
      roundResults.push({ entityId: q.entityId, kanji: q.kanji, correct: res.isCorrect, expected: res.expected });
      return res;
    }

    function next() {
      if (status !== 'active' || !locked) return { finished: status === 'finished' };
      if (index + 1 >= questions.length) { status = 'finished'; return { finished: true }; }
      index++;
      locked = false;
      selectedOption = null;
      feedback = null;
      return { finished: false };
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const accuracy = questions.length ? correctCount / questions.length : 0;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'kanji_reading', accuracy, comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      return { ...xpEval, coinsEarned, correctCount, total: questions.length, accuracyPct: Math.round(accuracy * 100), maxCombo, roundResults };
    }

    return { getState, selectOption, next, finalizeReward };
  }

  /* =========================================================================
   * M3.4 — KANJI MEMORY ENGINE (HANVIET / MEANING / READING)
   * ========================================================================= */
  function createMemorySession({ level = 'N5', subMode = 'hanviet', kanjiItems = [], pairCount = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);

    const eligible = (kanjiItems || []).filter(k => {
      if (subMode === 'hanviet') return Boolean(k.hanViet) && !k.isKokuji;
      if (subMode === 'reading') return (k.onyomi && k.onyomi.length > 0) || (k.kunyomi && k.kunyomi.length > 0);
      return Boolean(k.meaningVi);
    });

    // Ensure unique match labels so no ambiguous pairs exist on the board!
    const picked = [];
    const usedLabels = new Set();
    for (const k of deps.questionEngine.shuffle(eligible, rng)) {
      const label = subMode === 'hanviet'
        ? k.hanViet
        : subMode === 'reading'
          ? (k.onyomi[0] || k.kunyomi[0])
          : k.meaningVi.split(/[,;]/)[0].trim();
      if (!label || usedLabels.has(label)) continue;
      usedLabels.add(label);
      picked.push({ kanji: k, matchLabel: label });
      if (picked.length >= pairCount) break;
    }

    const cards = deps.questionEngine.shuffle(
      picked.flatMap((pair, idx) => [
        { cardId: `m-${idx}-a`, pairId: pair.kanji.id, side: 'kanji', text: pair.kanji.char, kanji: pair.kanji },
        { cardId: `m-${idx}-b`, pairId: pair.kanji.id, side: 'match', text: pair.matchLabel, kanji: pair.kanji }
      ]),
      rng
    );

    const sessionKey = deps.xpEngine.createSessionToken('kanji_memory', `${level}-${subMode}`);
    let status = 'active';
    const matchedPairIds = new Set();
    let openCardIds = [];
    let moves = 0;
    let misses = 0;
    let combo = 0;
    let maxCombo = 0;
    let lastMatchResult = null;
    let rewardClaimed = false;

    function getState() {
      return {
        sessionKey, level: String(level).toUpperCase(), subMode, status,
        pairCount: picked.length, matchedCount: matchedPairIds.size,
        moves, misses, combo, maxCombo, lastMatchResult,
        cards: cards.map(c => ({
          ...c,
          matched: matchedPairIds.has(c.pairId),
          flipped: openCardIds.includes(c.cardId) || matchedPairIds.has(c.pairId)
        }))
      };
    }

    function flipCard(cardId) {
      if (status !== 'active') return { action: 'finished' };
      const card = cards.find(c => c.cardId === cardId);
      if (!card || matchedPairIds.has(card.pairId) || openCardIds.includes(cardId)) return { action: 'noop' };

      // If 2 mismatched cards are open, close them first before flipping the new one
      if (openCardIds.length >= 2) {
        openCardIds = [];
      }

      openCardIds.push(cardId);
      lastMatchResult = null;

      if (openCardIds.length === 2) {
        moves++;
        const c1 = cards.find(c => c.cardId === openCardIds[0]);
        const c2 = cards.find(c => c.cardId === openCardIds[1]);
        if (c1.pairId === c2.pairId && c1.side !== c2.side) {
          matchedPairIds.add(c1.pairId);
          combo++;
          if (combo > maxCombo) maxCombo = combo;
          openCardIds = [];
          lastMatchResult = { matched: true, char: c1.kanji.char, meaningVi: c1.kanji.meaningVi, hanViet: c1.kanji.hanViet };
          if (matchedPairIds.size >= picked.length) {
            status = 'finished';
          }
          return { action: 'matched', finished: status === 'finished', pair: lastMatchResult };
        }
        misses++;
        combo = 0;
        lastMatchResult = { matched: false };
        return { action: 'mismatch', openCardIds: [...openCardIds] };
      }

      return { action: 'opened', cardId };
    }

    function clearMismatch() {
      if (openCardIds.length >= 2) openCardIds = [];
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const accuracy = moves > 0 ? Math.min(1, picked.length / moves) : 1;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'kanji_memory', accuracy: Math.max(0.5, accuracy), comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      const stars = misses <= 2 ? 3 : (misses <= 5 ? 2 : 1);
      return { ...xpEval, coinsEarned, moves, misses, stars, maxCombo, pairCount: picked.length };
    }

    return { getState, flipCard, clearMismatch, finalizeReward };
  }

  /* =========================================================================
   * M3.6 — KANJI BATTLE RPG ENGINE (TURN-BASED BOSS ARENA)
   * ========================================================================= */
  function createBattleSession({ level = 'N5', kanjiItems = [], seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const lvlUpper = String(level || 'N5').toUpperCase();
    const boss = REGION_BOSSES[lvlUpper] || REGION_BOSSES.N5;
    const rng = deps.questionEngine.createRng(seed);

    // Build deep pool of mixed Kanji battle questions (Reading / HanViet / Meaning)
    const eligible = (kanjiItems || []).filter(k => k && k.char && k.meaningVi);
    const shuffled = deps.questionEngine.shuffle(eligible, rng);
    const allMeanings = eligible.map(k => k.meaningVi);
    const allHv = eligible.map(k => k.hanViet).filter(Boolean);
    const allOn = eligible.flatMap(k => k.onyomi || []);

    const questions = shuffled.slice(0, 20).map((k, idx) => {
      const roll = idx % 3;
      if (roll === 0 && k.hanViet) {
        const built = deps.questionEngine.buildUniqueOptions(k.hanViet, allHv.filter(x => x !== k.hanViet), 4, rng);
        return {
          id: `btl:${lvlUpper}:hv:${idx}`, entityId: k.id, kanji: k.char,
          prompt: 'Chọn ÂM HÁN VIỆT để tung đòn!', options: built.options, answerIndex: built.answerIndex,
          explanation: `${k.char} [${k.hanViet}] — ${k.meaningVi}`
        };
      }
      if (roll === 1 && k.onyomi.length > 0) {
        const built = deps.questionEngine.buildUniqueOptions(k.onyomi[0], allOn.filter(x => !k.onyomi.includes(x)), 4, rng);
        return {
          id: `btl:${lvlUpper}:on:${idx}`, entityId: k.id, kanji: k.char,
          prompt: 'Chọn âm ONYOMI để chém đòn!', options: built.options, answerIndex: built.answerIndex,
          explanation: `${k.char} (${k.onyomi.join(', ')}) — ${k.meaningVi}`
        };
      }
      const built = deps.questionEngine.buildUniqueOptions(k.meaningVi, allMeanings.filter(x => x !== k.meaningVi), 4, rng);
      return {
        id: `btl:${lvlUpper}:vi:${idx}`, entityId: k.id, kanji: k.char,
        prompt: 'Chọn NGHĨA TIẾNG VIỆT để tấn công!', options: built.options, answerIndex: built.answerIndex,
        explanation: `${k.char}${k.hanViet ? ` [${k.hanViet}]` : ''} — ${k.meaningVi}`
      };
    });

    const sessionKey = deps.xpEngine.createSessionToken('kanji_battle', lvlUpper);
    let status = 'active'; // 'active' | 'victory' | 'defeat'
    let bossHp = boss.maxHp;
    const playerMaxHearts = 4;
    let playerHearts = playerMaxHearts;
    let qIndex = 0;
    let combo = 0;
    let maxCombo = 0;
    let turnsPlayed = 0;
    let correctHits = 0;
    let shieldUsed = false;
    let eliminatedIndices = [];
    let healUsed = false;
    let lastTurn = null;
    let rewardClaimed = false;
    const missedIds = [];

    function getState() {
      return {
        sessionKey, level: lvlUpper, boss, status,
        bossHp, bossMaxHp: boss.maxHp, bossHpPct: Math.max(0, Math.round((bossHp / boss.maxHp) * 100)),
        playerHearts, playerMaxHearts,
        currentQuestion: questions[qIndex % questions.length],
        eliminatedIndices: [...eliminatedIndices],
        combo, maxCombo, turnsPlayed, correctHits,
        shieldAvailable: !shieldUsed,
        healAvailable: !healUsed && combo >= 3 && playerHearts < playerMaxHearts,
        lastTurn, missedIds: [...missedIds]
      };
    }

    function useShield5050() {
      if (status !== 'active' || shieldUsed) return false;
      shieldUsed = true;
      const q = questions[qIndex % questions.length];
      const wrongIndices = [0, 1, 2, 3].filter(i => i !== q.answerIndex);
      eliminatedIndices = deps.questionEngine.shuffle(wrongIndices, rng).slice(0, 2);
      return true;
    }

    function useHeal() {
      if (status !== 'active' || healUsed || combo < 3 || playerHearts >= playerMaxHearts) return false;
      healUsed = true;
      playerHearts = Math.min(playerMaxHearts, playerHearts + 1);
      lastTurn = { type: 'heal', message: '✨ Hồi phục +1 Tim nhờ Nộ khí Combo!' };
      return true;
    }

    function answerTurn(optIdx) {
      if (status !== 'active') return { status };
      const q = questions[qIndex % questions.length];
      turnsPlayed++;
      const isCorrect = optIdx === q.answerIndex;
      eliminatedIndices = [];

      if (isCorrect) {
        correctHits++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
        const isCrit = combo >= 3;
        const damage = isCrit ? 35 : 20;
        bossHp = Math.max(0, bossHp - damage);
        lastTurn = {
          type: isCrit ? 'crit' : 'hit',
          damage,
          isCorrect: true,
          explanation: q.explanation,
          message: isCrit ? `⚡ CHÍ MẠNG ×${combo}! Gây ${damage} sát thương!` : `⚔️ Đánh trúng! Gây ${damage} sát thương.`
        };
        if (bossHp <= 0) {
          status = 'victory';
        } else {
          qIndex++;
        }
      } else {
        combo = 0;
        playerHearts = Math.max(0, playerHearts - 1);
        missedIds.push({ id: q.entityId, label: `${q.kanji} (${q.explanation})` });
        lastTurn = {
          type: 'miss',
          damage: 0,
          isCorrect: false,
          explanation: q.explanation,
          message: `💥 ${boss.name} phản công (-1 Tim)! Đáp án: ${q.options[q.answerIndex]}.`
        };
        if (playerHearts <= 0) {
          status = 'defeat';
        } else {
          qIndex++;
        }
      }
      return lastTurn;
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status === 'active' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const won = status === 'victory';
      const accuracy = turnsPlayed > 0 ? correctHits / turnsPlayed : 0;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'kanji_battle',
        accuracy: won ? Math.max(0.6, accuracy) : Math.min(0.25, accuracy),
        comboMax: maxCombo, sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = won
        ? deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy) + 15
        : Math.max(0, Math.round(xpEval.grantedXp * 0.2));
      return {
        ...xpEval, won, status, coinsEarned, boss, turnsPlayed, correctHits,
        accuracyPct: Math.round(accuracy * 100), maxCombo, missedIds
      };
    }

    return { getState, useShield5050, useHeal, answerTurn, finalizeReward };
  }

  return {
    REGION_BOSSES,
    createRadicalSession,
    createReadingSession,
    createMemorySession,
    createBattleSession
  };
});
