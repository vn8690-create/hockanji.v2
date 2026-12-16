/**
 * KANJI QUEST — Progress & Continue Learning Engine (Game Engine Module 6)
 * Computes 5-Region mastery percentages, per-skill breakdown, and Continue Learning recommendations.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.ProgressEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const REGION_TOTALS_BASELINE = Object.freeze({
    N5: { kanji: 99, vocab: 83, grammar: 60, reading: 24 },
    N4: { kanji: 186, vocab: 116, grammar: 63, reading: 16 },
    N3: { kanji: 367, vocab: 129, grammar: 114, reading: 6 },
    N2: { kanji: 210, vocab: 172, grammar: 123, reading: 6 },
    N1: { kanji: 254, vocab: 303, grammar: 75, reading: 6 }
  });

  function clampPct(done, total) {
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
  }

  function computeRegionProgress(level, playerSnapshot, actualTotals) {
    const lvlUpper = String(level || 'N5').toUpperCase();
    const lvlLower = lvlUpper.toLowerCase();
    const totals = actualTotals || REGION_TOTALS_BASELINE[lvlUpper] || { kanji: 1, vocab: 1, grammar: 1, reading: 1 };
    const snap = playerSnapshot || {};

    const kanjiDone = Math.min(totals.kanji, Number(snap.kanjiProgress?.[lvlLower] || 0));
    const vocabDone = Math.min(totals.vocab, (snap.vocabMastered?.[lvlLower] || []).length);
    const grammarDone = Math.min(totals.grammar, Number(snap.grammarProgress?.[lvlLower] || 0));
    const readingDone = Math.min(totals.reading, (snap.readingCompletedByLevel?.[lvlLower] || []).length);
    const jlptPassed = Number(snap.testStats?.[lvlLower]?.['thi-thu']?.attempts || 0) > 0;

    const kanjiPct = clampPct(kanjiDone, totals.kanji);
    const vocabPct = clampPct(vocabDone, totals.vocab);
    const grammarPct = clampPct(grammarDone, totals.grammar);
    const readingPct = clampPct(readingDone, totals.reading);

    const overallPct = Math.round(kanjiPct * 0.3 + vocabPct * 0.25 + grammarPct * 0.25 + readingPct * 0.2);

    return {
      level: lvlUpper,
      overallPct,
      stages: {
        kanji: { done: kanjiDone, total: totals.kanji, pct: kanjiPct },
        vocab: { done: vocabDone, total: totals.vocab, pct: vocabPct },
        grammar: { done: grammarDone, total: totals.grammar, pct: grammarPct },
        reading: { done: readingDone, total: totals.reading, pct: readingPct },
        jlpt: { attempted: jlptPassed }
      }
    };
  }

  function computeAllRegions(playerSnapshot, totalsByLevel = {}) {
    return ['N5', 'N4', 'N3', 'N2', 'N1'].map(lvl =>
      computeRegionProgress(lvl, playerSnapshot, totalsByLevel[lvl])
    );
  }

  /**
   * Resolves the highest-priority "Continue Learning" action for the HOME CTA.
   */
  function resolveContinueLearning(playerSnapshot) {
    const snap = playerSnapshot || {};

    // Priority 1: Active paused JLPT Mock Exam (legacy jlpt_paused_exam_* or kq paused)
    const pausedExams = snap.pausedExams || {};
    for (const lvl of ['n1', 'n2', 'n3', 'n4', 'n5']) {
      const p = pausedExams[lvl];
      if (p && Array.isArray(p.questions) && p.questions.length > 0) {
        return {
          type: 'resume_jlpt_mock',
          area: 'challenge',
          level: lvl.toUpperCase(),
          title: `Tiếp tục đề thi ${p.examCode || lvl.toUpperCase()}`,
          subtitle: `Đang dừng ở câu ${(p.index || 0) + 1}/${p.questions.length} · Còn ${Math.ceil((p.remaining || 0) / 60)} phút`,
          ctaLabel: 'Tiếp tục làm đề →'
        };
      }
    }

    // Priority 2: Last active Kanji Quest lesson/game snapshot
    if (snap.lastActivity && snap.lastActivity.area) {
      return {
        type: 'resume_activity',
        area: snap.lastActivity.area,
        level: snap.lastActivity.level || 'N5',
        mode: snap.lastActivity.mode || null,
        title: snap.lastActivity.title || 'Tiếp tục hành trình gần nhất',
        subtitle: snap.lastActivity.subtitle || `Cấp độ ${snap.lastActivity.level || 'N5'}`,
        ctaLabel: 'Tiếp tục ngay →'
      };
    }

    // Priority 3: First incomplete stage in active region (default N5)
    const activeLvl = (snap.activeLevel || 'N5').toUpperCase();
    const reg = computeRegionProgress(activeLvl, snap);
    if (reg.stages.kanji.pct < 100) {
      return {
        type: 'start_stage',
        area: 'kanji',
        level: activeLvl,
        title: `Chinh phục Kanji ${activeLvl}`,
        subtitle: `Đã học ${reg.stages.kanji.done}/${reg.stages.kanji.total} chữ · Thử ghép từ ngay`,
        ctaLabel: 'Vào Kanji Workshop →'
      };
    }
    return {
      type: 'start_stage',
      area: 'challenge',
      level: activeLvl,
      title: `Thử thách JLPT ${activeLvl}`,
      subtitle: 'Kiểm tra trình độ & phân tích điểm yếu',
      ctaLabel: 'Vào Thử thách →'
    };
  }

  return {
    REGION_TOTALS_BASELINE,
    computeRegionProgress,
    computeAllRegions,
    resolveContinueLearning
  };
});
