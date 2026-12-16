/**
 * KANJI QUEST — Unified SRS Review & Weakness Engine (Game Engine Module 7)
 * 6-stage Spaced Repetition System: [4h, 1d, 3d, 7d, 14d, 30d]
 * Ingests legacy *_mistake_bank + *_vocab_wrong + new game misses without destructive deletes.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.ReviewEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const HOUR_MS = 3600 * 1000;
  const DAY_MS = 24 * HOUR_MS;
  const SRS_INTERVALS_MS = Object.freeze([
    4 * HOUR_MS,
    1 * DAY_MS,
    3 * DAY_MS,
    7 * DAY_MS,
    14 * DAY_MS,
    30 * DAY_MS
  ]);

  function scheduleNextReview(currentStage, isCorrect, nowMs = Date.now()) {
    const prev = Math.max(0, Math.min(SRS_INTERVALS_MS.length - 1, Number(currentStage) || 0));
    if (!isCorrect) {
      return {
        stage: 0,
        nextReviewAt: nowMs + SRS_INTERVALS_MS[0],
        lastReviewedAt: nowMs,
        mastered: false
      };
    }
    const nextStage = Math.min(SRS_INTERVALS_MS.length - 1, prev + 1);
    return {
      stage: nextStage,
      nextReviewAt: nowMs + SRS_INTERVALS_MS[nextStage],
      lastReviewedAt: nowMs,
      mastered: prev >= SRS_INTERVALS_MS.length - 1
    };
  }

  function recordOutcome(srsMap, itemMeta, isCorrect, nowMs = Date.now()) {
    const nextMap = { ...(srsMap || {}) };
    const id = itemMeta?.id;
    if (!id) return nextMap;

    const existing = nextMap[id];
    if (!existing && isCorrect) {
      // Do not bloat review bank on first-try correct answers unless already tracked
      return nextMap;
    }

    const prevStage = existing ? existing.stage : 0;
    const sched = scheduleNextReview(prevStage, isCorrect, nowMs);
    nextMap[id] = {
      id,
      skill: itemMeta.skill || existing?.skill || 'kanji',
      level: String(itemMeta.level || existing?.level || 'N5').toUpperCase(),
      label: itemMeta.label || existing?.label || id,
      mistakeCount: (existing?.mistakeCount || 0) + (isCorrect ? 0 : 1),
      stage: sched.stage,
      nextReviewAt: sched.nextReviewAt,
      lastReviewedAt: sched.lastReviewedAt
    };
    return nextMap;
  }

  function getDueItems(srsMap, nowMs = Date.now(), filterLevel) {
    const list = Object.values(srsMap || {});
    return list
      .filter(item => {
        if (filterLevel && item.level !== String(filterLevel).toUpperCase()) return false;
        return !item.nextReviewAt || item.nextReviewAt <= nowMs;
      })
      .sort((a, b) => (a.nextReviewAt || 0) - (b.nextReviewAt || 0));
  }

  /**
   * Computes weakness analytics & personalized lesson suggestion for HOME and CHALLENGE.
   */
  function analyzeWeaknesses(playerSnapshot, nowMs = Date.now()) {
    const snap = playerSnapshot || {};
    const dueSrs = getDueItems(snap.srsItems, nowMs);
    const legacyMistakeCount = Object.values(snap.legacyMistakesByLevel || {}).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    );
    const legacyVocabWrongCount = Object.values(snap.legacyVocabWrongByLevel || {}).reduce(
      (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
      0
    );

    const skillBuckets = {
      kanji: { label: 'Kanji', correct: 0, total: 0, area: 'kanji' },
      vocab: { label: 'Từ vựng', correct: 0, total: 0, area: 'vocabulary' },
      grammar: { label: 'Ngữ pháp', correct: 0, total: 0, area: 'grammar' },
      reading: { label: 'Đọc hiểu', correct: 0, total: 0, area: 'challenge' }
    };

    // Aggregate from legacy *_test_stats & *_reading_stats
    for (const lvl of ['n5', 'n4', 'n3', 'n2', 'n1']) {
      const ts = snap.testStats?.[lvl] || {};
      const addStat = (bucket, st) => {
        if (!st) return;
        bucket.correct += Number(st.correct || 0);
        bucket.total += Number(st.total || 0);
      };
      addStat(skillBuckets.kanji, ts['kanji']);
      addStat(skillBuckets.kanji, ts['han-viet']);
      addStat(skillBuckets.vocab, ts['tu-vung']);
      addStat(skillBuckets.grammar, ts['ngu-phap']);

      const rs = snap.readingStats?.[lvl];
      if (rs) addStat(skillBuckets.reading, rs);
    }

    const skills = Object.entries(skillBuckets).map(([key, b]) => ({
      key,
      label: b.label,
      area: b.area,
      correct: b.correct,
      total: b.total,
      accuracyPct: b.total > 0 ? Math.round((b.correct / b.total) * 100) : null
    }));

    const testedSkills = skills.filter(s => s.accuracyPct !== null).sort((a, b) => a.accuracyPct - b.accuracyPct);
    const weakestSkill = testedSkills[0] || null;
    const totalDueCount = dueSrs.length + legacyMistakeCount + legacyVocabWrongCount;

    let suggestion;
    if (totalDueCount > 0) {
      suggestion = {
        priority: 'srs_due',
        area: 'challenge',
        title: `Có ${totalDueCount} mục cần ôn lại theo lịch SRS`,
        detail: legacyVocabWrongCount > 0
          ? `Bao gồm ${legacyMistakeCount + dueSrs.length} câu sai & ${legacyVocabWrongCount} từ vựng từng trả lời nhầm.`
          : 'Ôn lại đúng thời điểm giúp ghi nhớ dài hạn gấp 3 lần.',
        ctaLabel: 'Ôn điểm yếu ngay →'
      };
    } else if (weakestSkill && weakestSkill.accuracyPct < 75) {
      suggestion = {
        priority: 'weak_skill',
        area: weakestSkill.area,
        title: `Củng cố kỹ năng ${weakestSkill.label} (${weakestSkill.accuracyPct}%)`,
        detail: `Đây là kỹ năng có tỷ lệ đúng thấp nhất trong lịch sử luyện tập của bạn.`,
        ctaLabel: `Luyện ${weakestSkill.label} →`
      };
    } else {
      suggestion = {
        priority: 'starter_practice',
        area: 'kanji',
        title: 'Khởi động 3 phút ghép từ Kanji',
        detail: 'Luyện phản xạ nhận diện chữ Hán & từ ghép chuẩn JLPT để tích lũy XP đầu tiên.',
        ctaLabel: 'Thử Kanji Combination →'
      };
    }

    return {
      totalDueCount,
      dueSrsCount: dueSrs.length,
      legacyMistakeCount,
      legacyVocabWrongCount,
      skills,
      weakestSkill,
      suggestion
    };
  }

  const STAGE_LABELS = Object.freeze([
    'Mới học (4 giờ)',
    'Bậc 1 (1 ngày)',
    'Bậc 2 (3 ngày)',
    'Bậc 3 (7 ngày)',
    'Bậc 4 (14 ngày)',
    'Thuần thục (30 ngày)'
  ]);

  function recordReview(existing, opts = {}, nowMs = Date.now()) {
    const id = opts.entityId || opts.id || existing?.id;
    const passed = Boolean(opts.passed);
    const prevStage = existing ? existing.stage : 0;
    const sched = scheduleNextReview(prevStage, passed, nowMs);
    return {
      id,
      skill: opts.skill || opts.area || existing?.skill || 'kanji',
      level: String(opts.level || existing?.level || 'N5').toUpperCase(),
      label: opts.label || existing?.label || id,
      mistakeCount: (existing?.mistakeCount || 0) + (passed ? 0 : 1),
      stage: sched.stage,
      nextReviewAt: sched.nextReviewAt,
      lastReviewedAt: sched.lastReviewedAt
    };
  }

  return {
    SRS_INTERVALS_MS,
    STAGE_LABELS,
    scheduleNextReview,
    recordOutcome,
    recordReview,
    getDueItems,
    analyzeWeaknesses
  };
});
