/**
 * KANJI QUEST — Milestone 4: Vocabulary World Pure Game Engines
 * Implements all 5 Vocabulary Game Modes independently of DOM/UI:
 *  1. Match Word (Kanji/Kana ↔ Vietnamese meaning pairing board)
 *  2. Listen and Choose (Audio-first Japanese TTS + speed control + Kana hint fallback)
 *  3. Fill in the Blank (Verified clozeJa on N5–N2; honest Hán Việt/Context mode on N1 without inventing fake sentences)
 *  4. Word Memory (12-card flip board with unique non-ambiguous Vietnamese meanings)
 *  5. Sentence Completion (Verified exampleJa context completion + Vietnamese translation breakdown)
 *
 * Every session enforces per-round locks and idempotent `sessionKey` anti-XP-farming.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.VocabGamesEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function getDeps(injected = {}) {
    const kq = (typeof globalThis !== 'undefined' && globalThis.KanjiQuest) || {};
    return {
      questionEngine: injected.questionEngine || kq.QuestionEngine,
      validationEngine: injected.validationEngine || kq.ValidationEngine,
      xpEngine: injected.xpEngine || kq.XPEngine,
      rewardEngine: injected.rewardEngine || kq.RewardEngine
    };
  }

  function shortMeaning(meaningVi) {
    const clean = String(meaningVi || '').trim();
    const first = clean.split(/[;；]/)[0].trim();
    return first.length > 44 ? `${first.slice(0, 42)}…` : first;
  }

  function buildWordSummary(item) {
    return {
      id: item.id,
      legacyId: item.legacyId,
      level: item.level,
      word: item.word,
      kana: item.kana,
      hanViet: item.hanViet || '',
      meaningVi: item.meaningVi,
      pos: item.pos || 'Từ vựng',
      exampleJa: item.exampleJa || '',
      exampleVi: item.exampleVi || '',
      hasExample: Boolean(item.hasExample)
    };
  }

  function pickUniqueByMeaning(items, count, rng, shuffle) {
    const picked = [];
    const usedWords = new Set();
    const usedMeanings = new Set();
    for (const item of shuffle(items || [], rng)) {
      if (!item || !item.word || !item.meaningVi) continue;
      const mKey = shortMeaning(item.meaningVi).toLowerCase();
      if (usedWords.has(item.word) || usedMeanings.has(mKey)) continue;
      usedWords.add(item.word);
      usedMeanings.add(mKey);
      picked.push(item);
      if (picked.length >= count) break;
    }
    return picked;
  }

  /* =========================================================================
   * GAME 1 — MATCH WORD (PAIRING LEFT JA ↔ RIGHT VI BOARD)
   * ========================================================================= */
  function createMatchWordSession({ level = 'N5', vocabItems = [], pairCount = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const lvlUpper = String(level || 'N5').toUpperCase();
    const rng = deps.questionEngine.createRng(seed);
    const picked = pickUniqueByMeaning(vocabItems, pairCount, rng, deps.questionEngine.shuffle);

    if (picked.length < 2) {
      throw new Error(`Không đủ dữ liệu từ vựng ${lvlUpper} để tạo màn Match Word.`);
    }

    const leftCards = deps.questionEngine.shuffle(
      picked.map((v, i) => ({
        cardId: `mw-l-${i}`,
        pairId: v.id,
        word: v.word,
        kana: v.kana,
        hanViet: v.hanViet,
        item: buildWordSummary(v)
      })),
      rng
    );

    const rightCards = deps.questionEngine.shuffle(
      picked.map((v, i) => ({
        cardId: `mw-r-${i}`,
        pairId: v.id,
        meaning: shortMeaning(v.meaningVi),
        fullMeaning: v.meaningVi,
        item: buildWordSummary(v)
      })),
      rng
    );

    const sessionKey = deps.xpEngine.createSessionToken('vocab_game', `match-${lvlUpper}`);
    let status = 'active';
    const matchedIds = new Set();
    let selectedLeftId = null;
    let selectedRightId = null;
    let attempts = 0;
    let mistakes = 0;
    let combo = 0;
    let maxCombo = 0;
    let lastFeedback = null;
    let rewardClaimed = false;
    const missedItems = [];

    function evaluatePair() {
      if (!selectedLeftId || !selectedRightId) return { action: 'selected' };
      const left = leftCards.find(c => c.cardId === selectedLeftId);
      const right = rightCards.find(c => c.cardId === selectedRightId);
      attempts++;

      if (left && right && left.pairId === right.pairId) {
        matchedIds.add(left.pairId);
        combo++;
        if (combo > maxCombo) maxCombo = combo;
        lastFeedback = {
          isCorrect: true,
          wordInfo: left.item,
          message: `Chính xác! ${left.word} (${left.kana}) = ${left.item.meaningVi}.`
        };
        selectedLeftId = null;
        selectedRightId = null;
        if (matchedIds.size >= picked.length) status = 'finished';
        return { action: 'matched', isCorrect: true, finished: status === 'finished', feedback: lastFeedback };
      }

      mistakes++;
      combo = 0;
      if (left && !missedItems.some(m => m.id === left.pairId)) {
        missedItems.push({ id: left.pairId, label: `${left.word} (${left.kana}) — ${left.item.meaningVi}` });
      }
      lastFeedback = {
        isCorrect: false,
        wordInfo: left ? left.item : null,
        message: `Chưa khớp! 「${left?.word || ''}」 không có nghĩa là "${right?.meaning || ''}". Hãy thử lại!`
      };
      selectedLeftId = null;
      selectedRightId = null;
      return { action: 'mismatch', isCorrect: false, feedback: lastFeedback };
    }

    function selectLeft(cardId) {
      if (status !== 'active') return { action: 'finished' };
      const c = leftCards.find(x => x.cardId === cardId);
      if (!c || matchedIds.has(c.pairId)) return { action: 'noop' };
      selectedLeftId = selectedLeftId === cardId ? null : cardId;
      return selectedLeftId && selectedRightId ? evaluatePair() : { action: 'selected', side: 'left', cardId: selectedLeftId };
    }

    function selectRight(cardId) {
      if (status !== 'active') return { action: 'finished' };
      const c = rightCards.find(x => x.cardId === cardId);
      if (!c || matchedIds.has(c.pairId)) return { action: 'noop' };
      selectedRightId = selectedRightId === cardId ? null : cardId;
      return selectedLeftId && selectedRightId ? evaluatePair() : { action: 'selected', side: 'right', cardId: selectedRightId };
    }

    function getState() {
      return {
        sessionKey, mode: 'match', level: lvlUpper, status,
        totalPairs: picked.length, matchedCount: matchedIds.size,
        attempts, mistakes, combo, maxCombo, lastFeedback,
        selectedLeftId, selectedRightId,
        leftCards: leftCards.map(c => ({ ...c, matched: matchedIds.has(c.pairId), selected: c.cardId === selectedLeftId })),
        rightCards: rightCards.map(c => ({ ...c, matched: matchedIds.has(c.pairId), selected: c.cardId === selectedRightId })),
        missedItems: [...missedItems]
      };
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const accuracy = attempts > 0 ? Math.min(1, picked.length / attempts) : 1;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'vocab_game', accuracy: Math.max(0.5, accuracy), comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      const stars = mistakes === 0 ? 3 : (mistakes <= 2 ? 2 : 1);
      return {
        ...xpEval, coinsEarned, solved: matchedIds.size, total: picked.length,
        attempts, mistakes, stars, accuracyPct: Math.round(accuracy * 100), maxCombo, missedItems
      };
    }

    return { getState, selectLeft, selectRight, finalizeReward };
  }

  /* =========================================================================
   * SHARED MCQ RUNNER HELPER FOR LISTEN / FILL / COMPLETE
   * ========================================================================= */
  function createMcqVocabRunner({ mode, level, questions, meta = {}, deps }) {
    const lvlUpper = String(level || 'N5').toUpperCase();
    const sessionKey = deps.xpEngine.createSessionToken('vocab_game', `${mode}-${lvlUpper}`);
    let status = 'active';
    let index = 0;
    let correctCount = 0;
    let combo = 0;
    let maxCombo = 0;
    let locked = false;
    let selectedOption = null;
    let hintRevealed = false;
    let feedback = null;
    let rewardClaimed = false;
    const missedItems = [];

    function getState() {
      return {
        sessionKey, mode, level: lvlUpper, status, meta,
        index, total: questions.length, current: questions[index],
        locked, selectedOption, hintRevealed, feedback,
        correctCount, combo, maxCombo, missedItems: [...missedItems]
      };
    }

    function revealHint() {
      if (status !== 'active' || locked) return false;
      hintRevealed = true;
      return true;
    }

    function selectOption(optIdx) {
      if (status !== 'active' || locked) return { status: 'locked' };
      locked = true;
      selectedOption = optIdx;
      const q = questions[index];
      const res = deps.validationEngine.validateMcq(q, optIdx);
      feedback = {
        ...res,
        wordInfo: q.wordInfo
      };
      if (res.isCorrect) {
        correctCount++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
      } else {
        combo = 0;
        missedItems.push({
          id: q.wordInfo.id,
          label: `${q.wordInfo.word} (${q.wordInfo.kana}) — ${q.wordInfo.meaningVi}`
        });
      }
      return feedback;
    }

    function next() {
      if (status !== 'active' || !locked) return { finished: status === 'finished' };
      if (index + 1 >= questions.length) {
        status = 'finished';
        return { finished: true };
      }
      index++;
      locked = false;
      selectedOption = null;
      hintRevealed = false;
      feedback = null;
      return { finished: false };
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const accuracy = questions.length ? correctCount / questions.length : 0;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'vocab_game', accuracy, comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      return {
        ...xpEval, coinsEarned, solved: correctCount, total: questions.length,
        accuracyPct: Math.round(accuracy * 100), maxCombo, missedItems
      };
    }

    return { getState, revealHint, selectOption, next, finalizeReward };
  }

  /* =========================================================================
   * GAME 2 — LISTEN AND CHOOSE (AUDIO-FIRST LISTENING PRACTICE)
   * ========================================================================= */
  function createListenChooseSession({ level = 'N5', vocabItems = [], count = 8, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);
    const eligible = (vocabItems || []).filter(v => v && v.word && v.kana && v.meaningVi);
    const picked = pickUniqueByMeaning(eligible, count, rng, deps.questionEngine.shuffle);
    const allLabels = eligible.map(v => `${v.word} — ${shortMeaning(v.meaningVi)}`);

    const questions = picked.map((v, idx) => {
      const correctLabel = `${v.word} — ${shortMeaning(v.meaningVi)}`;
      const distractors = allLabels.filter(l => l !== correctLabel && !l.startsWith(`${v.word} —`));
      const built = deps.questionEngine.buildUniqueOptions(correctLabel, distractors, 4, rng);
      return {
        id: `vlisten:${level}:${v.id}:${idx}`,
        type: 'vocab_listen',
        speakText: v.word,
        speakKana: v.kana,
        hintText: `Cách đọc Kana: ${v.kana}${v.hanViet ? ` · Hán Việt: ${v.hanViet}` : ''}`,
        prompt: 'Nghe phát âm tiếng Nhật và chọn đúng từ vựng + nghĩa tương ứng:',
        options: built.options,
        answerIndex: built.answerIndex,
        wordInfo: buildWordSummary(v)
      };
    });

    return createMcqVocabRunner({ mode: 'listen', level, questions, deps });
  }

  /* =========================================================================
   * GAME 3 — FILL IN THE BLANK (REAL CLOZE ON N5–N2 · HONEST CONTEXT ON N1)
   * ========================================================================= */
  function createFillBlankSession({ level = 'N5', vocabItems = [], count = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);
    const withCloze = (vocabItems || []).filter(v => v && v.hasCloze && v.clozeJa && v.word);
    const allWords = (vocabItems || []).map(v => v.word).filter(Boolean);

    if (withCloze.length >= 4) {
      const picked = deps.questionEngine.shuffle(withCloze, rng).slice(0, Math.min(count, withCloze.length));
      const questions = picked.map((v, idx) => {
        const distractors = allWords.filter(w => w !== v.word);
        const built = deps.questionEngine.buildUniqueOptions(v.word, distractors, 4, rng);
        return {
          id: `vfill:${level}:${v.id}:${idx}`,
          type: 'vocab_fill',
          sentenceJa: v.clozeJa,
          translationHint: v.exampleVi || `Nghĩa từ cần điền: ${v.meaningVi}`,
          hintText: `Gợi ý: ${v.kana}${v.hanViet ? ` [${v.hanViet}]` : ''} — ${v.meaningVi}`,
          prompt: 'Chọn từ vựng phù hợp điền vào chỗ trống （　）:',
          options: built.options,
          answerIndex: built.answerIndex,
          wordInfo: buildWordSummary(v)
        };
      });
      return createMcqVocabRunner({ mode: 'fill', level, questions, meta: { usesVerifiedCloze: true }, deps });
    }

    // Honest N1 fallback (n1_moji_goi.json has 0 raw examples — NEVER invent fake N1 Japanese sentences!)
    const eligible = pickUniqueByMeaning(vocabItems, count, rng, deps.questionEngine.shuffle);
    const questions = eligible.map((v, idx) => {
      const distractors = allWords.filter(w => w !== v.word);
      const built = deps.questionEngine.buildUniqueOptions(v.word, distractors, 4, rng);
      return {
        id: `vfill-n1:${level}:${v.id}:${idx}`,
        type: 'vocab_fill',
        sentenceJa: `［（　）］ ＝ 「${v.meaningVi}」`,
        translationHint: v.hanViet ? `Âm Hán Việt: ${v.hanViet}` : `Cách đọc: ${v.kana}`,
        hintText: `Kana: ${v.kana}${v.hanViet ? ` · Hán Việt: ${v.hanViet}` : ''}`,
        prompt: 'Dữ liệu gốc N1 chưa có câu ví dụ — chọn đúng từ vựng N1 khớp nghĩa & Hán Việt:',
        options: built.options,
        answerIndex: built.answerIndex,
        wordInfo: buildWordSummary(v)
      };
    });
    return createMcqVocabRunner({
      mode: 'fill', level, questions,
      meta: { usesVerifiedCloze: false, fallbackReason: 'no_raw_examples' },
      deps
    });
  }

  /* =========================================================================
   * GAME 4 — WORD MEMORY (FLIP CARDS WORD ↔ VIETNAMESE MEANING)
   * ========================================================================= */
  function createWordMemorySession({ level = 'N5', vocabItems = [], pairCount = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const lvlUpper = String(level || 'N5').toUpperCase();
    const rng = deps.questionEngine.createRng(seed);
    const picked = pickUniqueByMeaning(vocabItems, pairCount, rng, deps.questionEngine.shuffle);

    const cards = deps.questionEngine.shuffle(
      picked.flatMap((v, idx) => [
        { cardId: `wm-${idx}-a`, pairId: v.id, side: 'word', text: v.word, subtext: v.kana, item: buildWordSummary(v) },
        { cardId: `wm-${idx}-b`, pairId: v.id, side: 'meaning', text: shortMeaning(v.meaningVi), subtext: v.hanViet || v.pos, item: buildWordSummary(v) }
      ]),
      rng
    );

    const sessionKey = deps.xpEngine.createSessionToken('vocab_game', `memory-${lvlUpper}`);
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
        sessionKey, mode: 'memory', level: lvlUpper, status,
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
      if (openCardIds.length >= 2) openCardIds = [];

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
          lastMatchResult = { matched: true, wordInfo: c1.item };
          if (matchedPairIds.size >= picked.length) status = 'finished';
          return { action: 'matched', finished: status === 'finished', wordInfo: c1.item };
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
        currentTotalXp, actionType: 'vocab_game', accuracy: Math.max(0.5, accuracy), comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      const stars = misses <= 2 ? 3 : (misses <= 5 ? 2 : 1);
      return {
        ...xpEval, coinsEarned, solved: matchedPairIds.size, total: picked.length,
        moves, misses, stars, accuracyPct: Math.round(accuracy * 100), maxCombo, missedItems: []
      };
    }

    return { getState, flipCard, clearMismatch, finalizeReward };
  }

  /* =========================================================================
   * GAME 5 — SENTENCE COMPLETION (CONTEXTUAL EXAMPLE COMPLETION)
   * ========================================================================= */
  function createSentenceCompletionSession({ level = 'N5', vocabItems = [], count = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);
    const withEx = (vocabItems || []).filter(v => v && v.hasExample && v.exampleJa && v.word && v.exampleJa.includes(v.word));

    if (withEx.length >= 4) {
      const picked = deps.questionEngine.shuffle(withEx, rng).slice(0, Math.min(count, withEx.length));
      const allChoiceObjects = withEx.map(v => `${v.word} (${v.kana})`);

      const questions = picked.map((v, idx) => {
        const idxPos = v.exampleJa.indexOf(v.word);
        const prefix = v.exampleJa.slice(0, idxPos);
        const suffix = v.exampleJa.slice(idxPos + v.word.length);
        const correctOpt = `${v.word} (${v.kana})`;
        const distractors = allChoiceObjects.filter(o => o !== correctOpt);
        const built = deps.questionEngine.buildUniqueOptions(correctOpt, distractors, 4, rng);

        return {
          id: `vcomp:${level}:${v.id}:${idx}`,
          type: 'vocab_complete',
          prefixJa: prefix,
          suffixJa: suffix,
          sentenceJa: `${prefix}［ ＿＿＿ ］${suffix}`,
          translationHint: v.exampleVi || `Ngữ cảnh cần từ có nghĩa: "${v.meaningVi}"`,
          hintText: `Từ loại: ${v.pos} · Nghĩa: ${v.meaningVi}${v.hanViet ? ` [${v.hanViet}]` : ''}`,
          prompt: 'Hoàn thiện câu tiếng Nhật với từ vựng phù hợp nhất theo ngữ cảnh:',
          options: built.options,
          answerIndex: built.answerIndex,
          wordInfo: buildWordSummary(v)
        };
      });

      return createMcqVocabRunner({ mode: 'complete', level, questions, meta: { usesVerifiedExamples: true }, deps });
    }

    // Honest N1 fallback (no raw sentences in n1_moji_goi.json)
    const eligible = pickUniqueByMeaning(vocabItems, count, rng, deps.questionEngine.shuffle);
    const allMeanings = (vocabItems || []).map(v => shortMeaning(v.meaningVi)).filter(Boolean);
    const questions = eligible.map((v, idx) => {
      const correctM = shortMeaning(v.meaningVi);
      const distractors = allMeanings.filter(m => m !== correctM);
      const built = deps.questionEngine.buildUniqueOptions(correctM, distractors, 4, rng);
      return {
        id: `vcomp-n1:${level}:${v.id}:${idx}`,
        type: 'vocab_complete',
        sentenceJa: `${v.word}（${v.kana}）${v.hanViet ? ` · [${v.hanViet}]` : ''}`,
        translationHint: 'Dữ liệu gốc N1 chưa có câu ví dụ — luyện sắc thái nghĩa chuẩn N1.',
        hintText: `Hán Việt: ${v.hanViet || '—'} · Kana: ${v.kana}`,
        prompt: 'Chọn sắc thái nghĩa tiếng Việt chính xác nhất cho từ N1 sau:',
        options: built.options,
        answerIndex: built.answerIndex,
        wordInfo: buildWordSummary(v)
      };
    });

    return createMcqVocabRunner({
      mode: 'complete', level, questions,
      meta: { usesVerifiedExamples: false, fallbackReason: 'no_raw_examples' },
      deps
    });
  }

  return {
    shortMeaning,
    createMatchWordSession,
    createListenChooseSession,
    createFillBlankSession,
    createWordMemorySession,
    createSentenceCompletionSession
  };
});
