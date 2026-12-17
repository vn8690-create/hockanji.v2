/**
 * KANJI QUEST — Milestone 4: Grammar Arena Pure Game Engines
 * Implements all 5 Grammar Game Modes strictly on verified clean examples (`item.cleanExamples`),
 * automatically excluding the 14 isolated corrupted VN/romaji-in-JA examples:
 *  1. Sentence Builder (Tap-to-Slot + Drag-Drop + Keyboard via DragDropEngine)
 *  2. Particle Challenge (Verified Japanese particles masked from clean grammar examples)
 *  3. Grammar Quiz (Pattern ↔ Meaning / Clean Example context quiz across N5–N1)
 *  4. Find the Mistake (Controlled particle/usage error detection with clear correction & rule)
 *  5. Conversation Challenge (Real Japanese responses mapped from verified clean examples + TTS)
 *
 * MANDATORY: Every single turn returns full grammar explanation (pattern, meaningVi, explanationVi,
 * verified Japanese sentence + Vietnamese translation).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.GrammarGamesEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const TARGET_PARTICLES = Object.freeze([
    'から', 'まで', 'より', 'ので', 'のに', 'ほど', 'だけ',
    'は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の'
  ]);

  const PARTICLE_SWAP_MAP = Object.freeze({
    'を': { wrong: 'に', reason: 'Trợ từ tân ngữ trực tiếp phải là 「を」 thay vì 「に」.' },
    'は': { wrong: 'を', reason: 'Trợ từ chủ đề câu phải là 「は」 chứ không dùng 「を」.' },
    'が': { wrong: 'を', reason: 'Trợ từ chủ ngữ / đối tượng trạng thái phải là 「が」 thay vì 「を」.' },
    'に': { wrong: 'を', reason: 'Vị trí/thời điểm/đích đến cần dùng 「に」 thay vì 「を」.' },
    'で': { wrong: 'を', reason: 'Địa điểm diễn ra hành động / phương tiện phải dùng 「で」 thay vì 「を」.' },
    'へ': { wrong: 'を', reason: 'Chỉ phương hướng di chuyển phải dùng 「へ」 thay vì 「を」.' },
    'と': { wrong: 'を', reason: 'Trợ từ liệt kê/cùng với/trích dẫn cần dùng 「と」 thay vì 「を」.' },
    'も': { wrong: 'を', reason: 'Trợ từ mang nghĩa "cũng" phải là 「も」 thay vì 「を」.' },
    'の': { wrong: 'を', reason: 'Trợ từ nối danh từ / sở hữu phải là 「の」 thay vì 「を」.' },
    'から': { wrong: 'まで', reason: 'Mốc bắt đầu / nguyên nhân cần dùng 「から」 thay vì 「まで」.' },
    'まで': { wrong: 'から', reason: 'Mốc kết thúc ("đến tận") cần dùng 「まで」 thay vì 「から」.' }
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

  function buildGrammarInfo(g, ex) {
    return {
      id: g.id,
      level: g.level,
      pattern: g.pattern,
      meaningVi: g.meaningVi,
      explanationVi: g.explanationVi,
      exampleJaPlain: ex ? ex.jaPlain : (g.cleanExamples[0]?.jaPlain || ''),
      exampleJaHtml: ex ? ex.jaHtml : (g.cleanExamples[0]?.jaHtml || ''),
      exampleVi: ex ? ex.vi : (g.cleanExamples[0]?.vi || '')
    };
  }

  /**
   * Segments a verified Japanese sentence into 3–6 natural blocks along clause/particle boundaries
   * while guaranteeing `blocks.join('') === jaPlain`.
   */
  function tokenizeJapaneseForBuilder(jaPlain) {
    const text = String(jaPlain || '').trim();
    if (!text) return [];

    // Split after natural clause markers / punctuation / single-char particles
    const raw = [];
    let buf = '';
    const chars = [...text];
    const breakChars = new Set(['、', '，', 'は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も']);

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      buf += ch;
      const isLast = i === chars.length - 1;
      const next = chars[i + 1] || '';
      const isCopulaDe = ch === 'で' && (next === 'す' || next === 'し');
      if (isLast) {
        raw.push(buf);
        buf = '';
      } else if (breakChars.has(ch) && !isCopulaDe && buf.length >= 2 && next !== '。' && next !== '？' && next !== '！') {
        raw.push(buf);
        buf = '';
      }
    }
    if (buf) raw.push(buf);

    // If too few chunks (< 3), split evenly into 4 readable pieces without losing any character
    let chunks = raw.filter(Boolean);
    if (chunks.length < 3 && chars.length >= 6) {
      chunks = [];
      const targetPieces = chars.length >= 12 ? 4 : 3;
      const step = Math.ceil(chars.length / targetPieces);
      for (let i = 0; i < chars.length; i += step) {
        chunks.push(chars.slice(i, i + step).join(''));
      }
    }

    // Merge if too many tiny chunks (> 6) so mobile tap-to-slot stays ergonomic
    while (chunks.length > 6) {
      let minIdx = 0;
      let minLen = Infinity;
      for (let i = 0; i < chunks.length - 1; i++) {
        const pairLen = chunks[i].length + chunks[i + 1].length;
        if (pairLen < minLen) {
          minLen = pairLen;
          minIdx = i;
        }
      }
      chunks.splice(minIdx, 2, chunks[minIdx] + chunks[minIdx + 1]);
    }

    return chunks;
  }

  /**
   * Finds a clean, natural standalone particle occurrence inside a verified Japanese sentence,
   * strictly avoiding false matches inside copulas (です/でした/でしょう) or lexical kana words.
   */
  function extractCleanParticleMatch(jaPlain) {
    const text = String(jaPlain || '').trim();
    if (text.length < 6) return null;

    for (const p of TARGET_PARTICLES) {
      let searchFrom = 1;
      while (searchFrom < text.length - p.length - 1) {
        const pos = text.indexOf(p, searchFrom);
        if (pos === -1 || pos >= text.length - p.length - 1) break;
        const prev = text[pos - 1];
        const next = text[pos + p.length];
        const after = text.slice(pos + p.length, pos + p.length + 4);
        const before = text.slice(Math.max(0, pos - 3), pos);

        // Guard against matching kana that belong to copulas, demonstratives, or non-particle lexical words
        let falseHit = false;
        if (p === 'で' && (/^(す|した|しょ|き|も|は)/.test(after) || /(ん|ない|つい)$/.test(before))) falseHit = true;
        if (p === 'は' && (/^(じ|や|な|い|ず|っ)/.test(after) || /(で|に|と|ご)$/.test(before) || (prev === 'ご' && next === 'ん'))) falseHit = true;
        if (p === 'が' && (/^(っ|ん|い|てら)/.test(after) || (prev === 'な' && next === 'ら') || /(ひら|あり|繋)$/.test(before))) falseHit = true;
        if (p === 'に' && (/^(っ|ち|ほ)/.test(after) || /(の|んな)$/.test(before))) falseHit = true;
        if (p === 'と' && (/^(て|き|こ|も|り)/.test(after) || /(こ|ちゃん)$/.test(before) || (prev === 'も' && /^より/.test(after)))) falseHit = true;
        if (p === 'も' && (/^(し|う|の|っ|と)/.test(after) || (prev === 'と' && next === 'に'))) falseHit = true;
        if (p === 'の' && (/^(で|に|だ|み)/.test(after) || /^[こそあど]$/.test(prev) || prev === 'も')) falseHit = true;
        if (p === 'だけ' && /いた$/.test(before)) falseHit = true;
        if (p === 'ので' && /も$/.test(before)) falseHit = true;
        if (p === 'から' && (/(べ|わ|ち)$/.test(before) || /^だ/.test(after))) falseHit = true;

        if (!falseHit && !/[。、！？「」『』（）()\s]/.test(prev) && !/[。、！？\s]/.test(next) && prev !== p && next !== p) {
          return {
            particle: p,
            index: pos,
            maskedJa: `${text.slice(0, pos)}［ ？ ］${text.slice(pos + p.length)}`
          };
        }
        searchFrom = pos + 1;
      }
    }
    return null;
  }

  /* =========================================================================
   * GAME 1 — SENTENCE BUILDER (TAP-TO-SLOT + DRAG-DROP + KEYBOARD)
   * ========================================================================= */
  function createSentenceBuilderSession({ level = 'N5', grammarItems = [], count = 5, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const lvlUpper = String(level || 'N5').toUpperCase();
    const rng = deps.questionEngine.createRng(seed);

    const eligible = [];
    for (const g of grammarItems || []) {
      for (const ex of g.cleanExamples || []) {
        if (!ex.isClean || !ex.jaPlain || ex.jaPlain.length < 6) continue;
        const chunks = tokenizeJapaneseForBuilder(ex.jaPlain);
        if (chunks.length >= 3 && chunks.length <= 6) {
          eligible.push({ g, ex, chunks });
        }
      }
    }

    if (eligible.length === 0) {
      throw new Error(`Không có ví dụ sạch đủ điều kiện cho Sentence Builder (${lvlUpper}).`);
    }

    const picked = deps.questionEngine.shuffle(eligible, rng).slice(0, Math.min(count, eligible.length));
    const rounds = picked.map((entry, idx) => {
      // Ensure shuffled tiles differ from exact answer order when possible
      let tileOrder = entry.chunks.map((text, cIdx) => ({ tileId: `sb-${idx}-${cIdx}`, char: text, label: text }));
      let shuffled = deps.questionEngine.shuffle(tileOrder, rng);
      if (shuffled.map(t => t.char).join('') === entry.ex.jaPlain && shuffled.length >= 2) {
        shuffled = [shuffled[1], shuffled[0], ...shuffled.slice(2)];
      }
      return {
        id: `gbuild:${lvlUpper}:${entry.g.id}:${idx}`,
        targetSentence: entry.ex.jaPlain,
        targetChunks: entry.chunks,
        tiles: shuffled,
        grammarInfo: buildGrammarInfo(entry.g, entry.ex)
      };
    });

    const sessionKey = deps.xpEngine.createSessionToken('grammar_game', `builder-${lvlUpper}`);
    let status = 'active';
    let roundIndex = 0;
    let solved = 0;
    let combo = 0;
    let maxCombo = 0;
    let roundLocked = false;
    let hintUsed = false;
    let feedback = null;
    let rewardClaimed = false;
    let slotSession = deps.dragDropEngine.createSlotSession({ slotCount: rounds[0].targetChunks.length, tiles: rounds[0].tiles });
    const missedItems = [];

    function getState() {
      return {
        sessionKey, mode: 'builder', level: lvlUpper, status,
        roundIndex, totalRounds: rounds.length,
        currentRound: rounds[roundIndex],
        slotState: slotSession.getState(),
        roundLocked, hintUsed, feedback, solved, combo, maxCombo, missedItems: [...missedItems]
      };
    }

    function tapTile(tileId) { if (status !== 'active' || roundLocked) return; feedback = null; return slotSession.tapTile(tileId); }
    function tapSlot(idx) { if (status !== 'active' || roundLocked) return; feedback = null; return slotSession.tapSlot(idx); }
    function dropTile(tileId, idx) { if (status !== 'active' || roundLocked) return; feedback = null; return slotSession.placeTileInSlot(tileId, idx); }
    function clearSlots() { if (status !== 'active' || roundLocked) return; feedback = null; slotSession.clearAll(); }
    function backspace() { if (status !== 'active' || roundLocked) return; feedback = null; slotSession.backspace(); }

    function useHint() {
      if (status !== 'active' || roundLocked) return false;
      hintUsed = true;
      const r = rounds[roundIndex];
      const firstTile = r.tiles.find(t => t.char === r.targetChunks[0]);
      if (firstTile) slotSession.placeTileInSlot(firstTile.tileId, 0);
      return true;
    }

    function submitAnswer() {
      if (status !== 'active' || roundLocked) return { status: 'locked' };
      const r = rounds[roundIndex];
      const vals = slotSession.getState().values;
      if (vals.some(v => !v)) {
        feedback = { isCorrect: false, status: 'incomplete', message: 'Hãy xếp đủ tất cả các mảnh vào câu trước khi kiểm tra.', grammarInfo: r.grammarInfo };
        return feedback;
      }
      const userSentence = vals.join('');
      if (userSentence === r.targetSentence) {
        roundLocked = true;
        solved++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
        feedback = {
          isCorrect: true,
          status: 'correct',
          message: `Chính xác! Câu chuẩn: ${r.targetSentence}`,
          grammarInfo: r.grammarInfo
        };
        return feedback;
      }
      combo = 0;
      feedback = {
        isCorrect: false,
        status: 'wrong',
        message: `Thứ tự chưa chuẩn (${userSentence}). Chú ý vị trí trợ từ và mẫu 「${r.grammarInfo.pattern}」 — thử xếp lại hoặc bấm Gợi ý!`,
        grammarInfo: r.grammarInfo
      };
      return feedback;
    }

    function revealAndSkip() {
      if (status !== 'active' || roundLocked) return;
      const r = rounds[roundIndex];
      roundLocked = true;
      combo = 0;
      slotSession.clearAll();
      const used = new Set();
      r.targetChunks.forEach((chunk, i) => {
        const tile = r.tiles.find(t => t.char === chunk && !used.has(t.tileId));
        if (tile) {
          used.add(tile.tileId);
          slotSession.placeTileInSlot(tile.tileId, i);
        }
      });
      missedItems.push({ id: r.grammarInfo.id, label: `${r.grammarInfo.pattern} — ${r.grammarInfo.meaningVi}` });
      feedback = {
        isCorrect: false,
        status: 'revealed',
        message: `Đáp án chuẩn: ${r.targetSentence}`,
        grammarInfo: r.grammarInfo
      };
    }

    function nextRound() {
      if (status !== 'active' || !roundLocked) return { finished: status === 'finished' };
      if (roundIndex + 1 >= rounds.length) { status = 'finished'; return { finished: true }; }
      roundIndex++;
      roundLocked = false;
      hintUsed = false;
      feedback = null;
      slotSession = deps.dragDropEngine.createSlotSession({
        slotCount: rounds[roundIndex].targetChunks.length,
        tiles: rounds[roundIndex].tiles
      });
      return { finished: false };
    }

    function finalizeReward({ currentTotalXp = 0, claimedSessionKeys = [] } = {}) {
      if (status !== 'finished' || rewardClaimed) return { grantedXp: 0, coinsEarned: 0, duplicateBlocked: true };
      rewardClaimed = true;
      const accuracy = rounds.length ? solved / rounds.length : 0;
      const xpEval = deps.xpEngine.evaluateAward({
        currentTotalXp, actionType: 'grammar_game', accuracy, comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      return {
        ...xpEval, coinsEarned, solved, total: rounds.length,
        accuracyPct: Math.round(accuracy * 100), maxCombo, missedItems
      };
    }

    return { getState, tapTile, tapSlot, dropTile, clearSlots, backspace, useHint, submitAnswer, revealAndSkip, nextRound, finalizeReward };
  }

  /* =========================================================================
   * SHARED GRAMMAR MCQ RUNNER (MANDATORY EXPLANATION AFTER EVERY TURN)
   * ========================================================================= */
  function createGrammarMcqRunner({ mode, level, questions, deps }) {
    const lvlUpper = String(level || 'N5').toUpperCase();
    const sessionKey = deps.xpEngine.createSessionToken('grammar_game', `${mode}-${lvlUpper}`);
    let status = 'active';
    let index = 0;
    let correctCount = 0;
    let combo = 0;
    let maxCombo = 0;
    let locked = false;
    let selectedOption = null;
    let feedback = null;
    let rewardClaimed = false;
    const missedItems = [];

    function getState() {
      return {
        sessionKey, mode, level: lvlUpper, status,
        index, total: questions.length, current: questions[index],
        locked, selectedOption, feedback, correctCount, combo, maxCombo,
        missedItems: [...missedItems]
      };
    }

    function selectOption(optIdx) {
      if (status !== 'active' || locked) return { status: 'locked' };
      locked = true;
      selectedOption = optIdx;
      const q = questions[index];
      const res = deps.validationEngine.validateMcq(q, optIdx);
      feedback = {
        ...res,
        reasonVi: q.reasonVi || '',
        grammarInfo: q.grammarInfo
      };
      if (res.isCorrect) {
        correctCount++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
      } else {
        combo = 0;
        missedItems.push({
          id: q.grammarInfo.id,
          label: `${q.grammarInfo.pattern} — ${q.grammarInfo.meaningVi}`
        });
      }
      return feedback;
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
        currentTotalXp, actionType: 'grammar_game', accuracy, comboMax: maxCombo,
        sessionKey, completedValidly: true, claimedSessionKeys
      });
      const coinsEarned = deps.rewardEngine.calculateCoinsForSession(xpEval.grantedXp, accuracy);
      return {
        ...xpEval, coinsEarned, solved: correctCount, total: questions.length,
        accuracyPct: Math.round(accuracy * 100), maxCombo, missedItems
      };
    }

    return { getState, selectOption, next, finalizeReward };
  }

  /* =========================================================================
   * GAME 2 — PARTICLE CHALLENGE (VERIFIED PARTICLES FROM CLEAN EXAMPLES)
   * ========================================================================= */
  function createParticleChallengeSession({ level = 'N5', grammarItems = [], count = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);

    const eligible = [];
    for (const g of grammarItems || []) {
      for (const ex of g.cleanExamples || []) {
        if (!ex.isClean) continue;
        const m = extractCleanParticleMatch(ex.jaPlain);
        if (m) eligible.push({ g, ex, match: m });
      }
    }

    const picked = deps.questionEngine.shuffle(eligible, rng).slice(0, Math.min(count, eligible.length));
    const singlePool = ['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も', 'の'];
    const doublePool = ['から', 'まで', 'より', 'ので', 'のに', 'ほど', 'だけ'];
    // Exclude particles that can also be grammatically valid in the same blank (e.g. 日本へ/に, Aは/が/も, から/ので)
    const AMBIGUOUS_DISTRACTORS = Object.freeze({
      'へ': ['に'],
      'に': ['へ'],
      'は': ['が', 'も'],
      'が': ['は', 'も'],
      'も': ['は', 'が'],
      'から': ['ので'],
      'ので': ['から']
    });

    const questions = picked.map((entry, idx) => {
      const p = entry.match.particle;
      const blocked = new Set([p, ...(AMBIGUOUS_DISTRACTORS[p] || [])]);
      const distractorPool = (p.length === 1 ? singlePool : doublePool).filter(x => !blocked.has(x));
      const built = deps.questionEngine.buildUniqueOptions(p, distractorPool, 4, rng);
      return {
        id: `gpart:${level}:${entry.g.id}:${idx}`,
        type: 'grammar_particle',
        prompt: 'Chọn trợ từ đúng để hoàn thiện câu tiếng Nhật:',
        displayJa: entry.match.maskedJa,
        translationVi: entry.ex.vi,
        options: built.options,
        answerIndex: built.answerIndex,
        reasonVi: `Trợ từ đúng là 「${p}」 trong câu mẫu của cấu trúc ${entry.g.pattern} (${entry.g.meaningVi}).`,
        grammarInfo: buildGrammarInfo(entry.g, entry.ex)
      };
    });

    return createGrammarMcqRunner({ mode: 'particle', level, questions, deps });
  }

  /* =========================================================================
   * GAME 3 — GRAMMAR QUIZ (PATTERN ↔ MEANING & CLEAN CONTEXT)
   * ========================================================================= */
  function createGrammarQuizSession({ level = 'N5', grammarItems = [], count = 8, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);
    const eligible = (grammarItems || []).filter(g => g && g.pattern && g.meaningVi && g.cleanExamples && g.cleanExamples.length > 0);
    const picked = deps.questionEngine.shuffle(eligible, rng).slice(0, Math.min(count, eligible.length));

    const allMeanings = eligible.map(g => g.meaningVi);
    const allPatterns = eligible.map(g => g.pattern);

    const questions = picked.map((g, idx) => {
      const ex = g.cleanExamples[0];
      const askMeaning = idx % 2 === 0;
      if (askMeaning) {
        const built = deps.questionEngine.buildUniqueOptions(g.meaningVi, allMeanings.filter(m => m !== g.meaningVi), 4, rng);
        return {
          id: `gquiz:${level}:${g.id}:m:${idx}`,
          type: 'grammar_quiz',
          prompt: `Mẫu ngữ pháp 「${g.pattern}」 có ý nghĩa là gì?`,
          displayJa: g.pattern,
          subJaHtml: ex.jaHtml,
          translationVi: '',
          options: built.options,
          answerIndex: built.answerIndex,
          reasonVi: `「${g.pattern}」 nghĩa là "${g.meaningVi}". ${g.explanationVi}`,
          grammarInfo: buildGrammarInfo(g, ex)
        };
      }
      const built = deps.questionEngine.buildUniqueOptions(g.pattern, allPatterns.filter(p => p !== g.pattern), 4, rng);
      return {
        id: `gquiz:${level}:${g.id}:p:${idx}`,
        type: 'grammar_quiz',
        prompt: `Chọn mẫu ngữ pháp phù hợp với ý nghĩa: "${g.meaningVi}"`,
        displayJa: ex.vi || g.meaningVi,
        translationVi: '',
        options: built.options,
        answerIndex: built.answerIndex,
        reasonVi: `Mẫu đúng là 「${g.pattern}」 (${g.meaningVi}). ${g.explanationVi}`,
        grammarInfo: buildGrammarInfo(g, ex)
      };
    });

    return createGrammarMcqRunner({ mode: 'quiz', level, questions, deps });
  }

  /* =========================================================================
   * GAME 4 — FIND THE MISTAKE (CONTROLLED PARTICLE MUTATION ON CLEAN EXAMPLES)
   * ========================================================================= */
  function createFindMistakeSession({ level = 'N5', grammarItems = [], count = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);

    const eligible = [];
    for (const g of grammarItems || []) {
      for (const ex of g.cleanExamples || []) {
        if (!ex.isClean || ex.jaPlain.length < 8) continue;
        const m = extractCleanParticleMatch(ex.jaPlain);
        if (!m || !PARTICLE_SWAP_MAP[m.particle]) continue;
        const chunks = tokenizeJapaneseForBuilder(ex.jaPlain);
        if (chunks.length < 3) continue;
        // Find which chunk contains the target particle at m.index
        let offset = 0;
        let targetChunkIdx = -1;
        let localPos = -1;
        for (let i = 0; i < chunks.length; i++) {
          const end = offset + chunks[i].length;
          if (m.index >= offset && m.index + m.particle.length <= end) {
            targetChunkIdx = i;
            localPos = m.index - offset;
            break;
          }
          offset = end;
        }
        if (targetChunkIdx === -1) continue;
        eligible.push({ g, ex, match: m, chunks, targetChunkIdx, localPos });
      }
    }

    const picked = deps.questionEngine.shuffle(eligible, rng).slice(0, Math.min(count, eligible.length));
    const labels = ['A', 'B', 'C', 'D', 'E', 'F'];

    const questions = picked.map((entry, idx) => {
      const swap = PARTICLE_SWAP_MAP[entry.match.particle];
      const mutatedChunks = [...entry.chunks];
      const origChunk = mutatedChunks[entry.targetChunkIdx];
      const badChunk =
        origChunk.slice(0, entry.localPos) +
        swap.wrong +
        origChunk.slice(entry.localPos + entry.match.particle.length);
      mutatedChunks[entry.targetChunkIdx] = badChunk;

      // Ensure max 4 options by keeping targetChunkIdx + up to 3 neighbors if > 4 chunks
      let startSlice = 0;
      if (mutatedChunks.length > 4) {
        startSlice = Math.max(0, Math.min(entry.targetChunkIdx - 1, mutatedChunks.length - 4));
      }
      const displayChunks = mutatedChunks.slice(startSlice, startSlice + 4);
      const answerIndex = entry.targetChunkIdx - startSlice;

      return {
        id: `gerr:${level}:${entry.g.id}:${idx}`,
        type: 'grammar_mistake',
        prompt: 'Tìm đoạn có lỗi sai ngữ pháp/trợ từ trong câu tiếng Nhật sau:',
        displayJa: mutatedChunks.join(' / '),
        translationVi: `Ý muốn diễn đạt: "${entry.ex.vi}"`,
        wrongToken: swap.wrong,
        correctToken: entry.match.particle,
        options: displayChunks.map((ch, i) => `[${labels[i]}] ${ch}`),
        answerIndex,
        reasonVi: `Đoạn [${labels[answerIndex]}] sai ở 「${swap.wrong}」 → phải sửa thành 「${entry.match.particle}」. ${swap.reason}`,
        grammarInfo: buildGrammarInfo(entry.g, entry.ex)
      };
    });

    return createGrammarMcqRunner({ mode: 'mistake', level, questions, deps });
  }

  /* =========================================================================
   * GAME 5 — CONVERSATION CHALLENGE (SITUATIONAL JAPANESE DIALOGUE + TTS)
   * ========================================================================= */
  function createConversationChallengeSession({ level = 'N5', grammarItems = [], count = 6, seed, deps: inj } = {}) {
    const deps = getDeps(inj);
    const rng = deps.questionEngine.createRng(seed);
    const speakers = [
      { name: 'Sakura (Bạn học)', emoji: '🌸' },
      { name: 'Kenji (Đồng nghiệp)', emoji: '💼' },
      { name: 'Sensei (Giáo viên)', emoji: '🎓' },
      { name: 'Yuki (Senpai)', emoji: '⛩️' }
    ];

    const eligible = [];
    for (const g of grammarItems || []) {
      const ex = (g.cleanExamples || []).find(e => e.isClean && e.jaPlain && e.vi);
      if (ex) eligible.push({ g, ex });
    }

    const picked = deps.questionEngine.shuffle(eligible, rng).slice(0, Math.min(count, eligible.length));
    const allJa = eligible.map(e => e.ex.jaPlain);

    const questions = picked.map((entry, idx) => {
      const speaker = speakers[idx % speakers.length];
      const distractors = allJa.filter(s => s !== entry.ex.jaPlain);
      const built = deps.questionEngine.buildUniqueOptions(entry.ex.jaPlain, distractors, 4, rng);
      return {
        id: `gconv:${level}:${entry.g.id}:${idx}`,
        type: 'grammar_conversation',
        speaker,
        situationVi: `Trong hội thoại với ${speaker.name}, bạn muốn diễn đạt: "${entry.ex.vi}"`,
        targetPatternHint: `Gợi ý mẫu câu: ${entry.g.pattern} (${entry.g.meaningVi})`,
        prompt: 'Chọn câu nói tiếng Nhật tự nhiên & đúng ngữ pháp nhất:',
        displayJa: entry.ex.vi,
        translationVi: `Mẫu mục tiêu: ${entry.g.pattern}`,
        options: built.options,
        answerIndex: built.answerIndex,
        reasonVi: `Câu chuẩn dùng mẫu 「${entry.g.pattern}」: ${entry.ex.jaPlain} (${entry.ex.vi}).`,
        grammarInfo: buildGrammarInfo(entry.g, entry.ex)
      };
    });

    return createGrammarMcqRunner({ mode: 'conversation', level, questions, deps });
  }

  return {
    tokenizeJapaneseForBuilder,
    extractCleanParticleMatch,
    createSentenceBuilderSession,
    createParticleChallengeSession,
    createGrammarQuizSession,
    createFindMistakeSession,
    createConversationChallengeSession
  };
});
