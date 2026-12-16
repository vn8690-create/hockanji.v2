/**
 * KANJI QUEST — Question Engine (Game Engine Module 1)
 * Pure logic decoupled from DOM and raw JSON files.
 * Uses unbiased Fisher-Yates shuffling and prioritizes SRS due items.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.QuestionEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function createRng(seed) {
    if (typeof seed !== 'number') return Math.random;
    let s = seed >>> 0;
    return function next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(array, rng = Math.random) {
    const copy = Array.isArray(array) ? [...array] : [];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function prioritizeWeak(items, weakIds = [], count = 10, rng = Math.random) {
    const weakSet = new Set(Array.isArray(weakIds) ? weakIds : []);
    const weakItems = shuffle(items.filter(i => weakSet.has(i.id)), rng);
    const otherItems = shuffle(items.filter(i => !weakSet.has(i.id)), rng);
    const weakQuota = Math.min(weakItems.length, Math.max(1, Math.ceil(count * 0.3)));
    const combined = [
      ...weakItems.slice(0, weakQuota),
      ...otherItems,
      ...weakItems.slice(weakQuota)
    ];
    return combined.slice(0, Math.min(count, combined.length));
  }

  function buildUniqueOptions(correctValue, distractorPool, optionCount = 4, rng = Math.random) {
    const seen = new Set([String(correctValue)]);
    const distractors = [];
    for (const candidate of shuffle(distractorPool, rng)) {
      const val = String(candidate || '').trim();
      if (!val || seen.has(val)) continue;
      seen.add(val);
      distractors.push(val);
      if (distractors.length >= optionCount - 1) break;
    }
    const options = shuffle([String(correctValue), ...distractors], rng);
    return {
      options,
      answerIndex: options.indexOf(String(correctValue))
    };
  }

  /**
   * Generates Kanji Combination puzzles from verified 2-4 Kanji compound entities.
   */
  function generateCombinationQuestions(compounds, kanjiPool = [], options = {}) {
    const rng = createRng(options.seed);
    const count = options.count || 6;
    const poolSize = options.tilePoolSize || 6;
    const eligible = (compounds || []).filter(c => c && Array.isArray(c.chars) && c.chars.length >= 2 && c.chars.length <= 3);
    const picked = prioritizeWeak(eligible, options.weakIds, count, rng);

    const allDistractorChars = [];
    (kanjiPool || []).forEach(k => { if (k?.char) allDistractorChars.push(k.char); });
    eligible.forEach(c => c.chars.forEach(ch => allDistractorChars.push(ch)));

    return picked.map((compound, idx) => {
      const requiredChars = [...compound.chars];
      const usedSet = new Set(requiredChars);
      const distractors = [];
      for (const ch of shuffle(allDistractorChars, rng)) {
        if (usedSet.has(ch)) continue;
        usedSet.add(ch);
        distractors.push(ch);
        if (requiredChars.length + distractors.length >= Math.max(poolSize, requiredChars.length + 3)) break;
      }

      const tiles = shuffle([...requiredChars, ...distractors], rng).map((ch, tIdx) => ({
        tileId: `tile-${idx}-${tIdx}`,
        char: ch
      }));

      return {
        id: `q:comb:${compound.id}:${idx}`,
        type: 'kanji_combination',
        entityId: compound.id,
        level: compound.level,
        promptVi: compound.meaningVi,
        slotCount: compound.chars.length,
        targetWord: compound.word,
        targetKana: compound.kana,
        targetHanViet: compound.hanViet || '',
        exampleJa: compound.exampleJa || '',
        exampleVi: compound.exampleVi || '',
        tiles,
        hintStep1: compound.hanViet ? `Âm Hán Việt: ${compound.hanViet}` : `Cách đọc: ${compound.kana}`,
        hintStep2: `Chữ đầu tiên là 「${compound.chars[0]}」`
      };
    });
  }

  /**
   * Generates Kanji Reading (Onyomi / Kunyomi) questions safely skipping empty/None readings.
   */
  function generateKanjiReadingQuestions(kanjiItems, options = {}) {
    const rng = createRng(options.seed);
    const count = options.count || 8;
    const eligible = (kanjiItems || []).filter(k => (k.onyomi && k.onyomi.length > 0) || (k.kunyomi && k.kunyomi.length > 0));
    const picked = prioritizeWeak(eligible, options.weakIds, count, rng);

    const allOn = eligible.flatMap(k => k.onyomi || []);
    const allKun = eligible.flatMap(k => k.kunyomi || []);

    return picked.map((k, idx) => {
      const hasOn = k.onyomi && k.onyomi.length > 0;
      const hasKun = k.kunyomi && k.kunyomi.length > 0;
      const readingKind = (hasOn && hasKun) ? (rng() < 0.5 ? 'onyomi' : 'kunyomi') : (hasOn ? 'onyomi' : 'kunyomi');
      const validAnswers = readingKind === 'onyomi' ? k.onyomi : k.kunyomi;
      const correctReading = validAnswers[0];
      const pool = readingKind === 'onyomi' ? allOn : allKun;
      const built = buildUniqueOptions(correctReading, pool.filter(r => !validAnswers.includes(r)), 4, rng);

      return {
        id: `q:read:${k.id}:${readingKind}:${idx}`,
        type: 'kanji_reading',
        entityId: k.id,
        level: k.level,
        kanji: k.char,
        readingKind,
        promptLabel: readingKind === 'onyomi' ? 'Chọn âm ONYOMI đúng' : 'Chọn âm KUNYOMI đúng',
        hanViet: k.hanViet,
        meaningVi: k.meaningVi,
        validAnswers,
        options: built.options,
        answerIndex: built.answerIndex,
        examples: k.examples || []
      };
    });
  }

  /**
   * Generates Vocabulary MCQ questions (meaning / reading / cloze).
   */
  function generateVocabQuestions(vocabItems, options = {}) {
    const rng = createRng(options.seed);
    const count = options.count || 8;
    const mode = options.mode || 'meaning';
    const eligible = mode === 'cloze'
      ? (vocabItems || []).filter(v => v.hasCloze)
      : (vocabItems || []).filter(v => v.word && v.meaningVi);

    const picked = prioritizeWeak(eligible, options.weakIds, count, rng);

    return picked.map((item, idx) => {
      if (mode === 'cloze') {
        const built = buildUniqueOptions(item.word, eligible.map(v => v.word), 4, rng);
        return {
          id: `q:vcloze:${item.id}:${idx}`,
          type: 'vocab_cloze',
          entityId: item.id,
          level: item.level,
          promptJa: item.clozeJa,
          promptVi: item.exampleVi,
          options: built.options,
          answerIndex: built.answerIndex,
          word: item.word,
          kana: item.kana,
          meaningVi: item.meaningVi,
          exampleJa: item.exampleJa
        };
      }
      const built = buildUniqueOptions(item.meaningVi, eligible.map(v => v.meaningVi), 4, rng);
      return {
        id: `q:vmean:${item.id}:${idx}`,
        type: 'vocab_mcq',
        entityId: item.id,
        level: item.level,
        word: item.word,
        kana: item.kana,
        hanViet: item.hanViet,
        options: built.options,
        answerIndex: built.answerIndex,
        meaningVi: item.meaningVi,
        exampleJa: item.exampleJa,
        exampleVi: item.exampleVi
      };
    });
  }

  return {
    createRng,
    shuffle,
    prioritizeWeak,
    buildUniqueOptions,
    generateCombinationQuestions,
    generateKanjiReadingQuestions,
    generateVocabQuestions
  };
});
