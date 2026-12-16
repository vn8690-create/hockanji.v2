/**
 * KANJI QUEST — Reward, Streak, Daily Quest & Achievement Engine (Game Engine Module 5)
 * Fixes the legacy bug where "Giữ sạch sổ câu sai" auto-completed to 33% with zero study!
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.RewardEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const ACHIEVEMENTS = Object.freeze([
    { id: 'ach-first-step', name: 'Khởi Hành Anh Đào', desc: 'Tích lũy 50 XP đầu tiên', icon: '🌸', coinReward: 20, check: s => s.totalXp >= 50 },
    { id: 'ach-streak-3', name: 'Ngọn Lửa Bền Bỉ', desc: 'Duy trì chuỗi học 3 ngày liên tục', icon: '🔥', coinReward: 30, check: s => s.streak >= 3 },
    { id: 'ach-vocab-20', name: 'Kho Báu Từ Vựng', desc: 'Đánh dấu thuộc 20 từ vựng', icon: '📜', coinReward: 35, check: s => s.vocabMasteredCount >= 20 },
    { id: 'ach-reading-5', name: 'Độc Giả Nhật Ngữ', desc: 'Hoàn thành 5 bài đọc hiểu', icon: '📖', coinReward: 40, check: s => s.readingCompletedCount >= 5 },
    { id: 'ach-writing-10', name: 'Bút Lông Tinh Xảo', desc: 'Hoàn thành luyện viết 10 chữ Kanji', icon: '✍️', coinReward: 40, check: s => s.writtenKanjiCount >= 10 },
    { id: 'ach-jlpt-challenger', name: 'Chiến Binh JLPT', desc: 'Hoàn thành ít nhất 1 đề thi thử JLPT', icon: '⚔️', coinReward: 60, check: s => s.jlptAttempts >= 1 },
    { id: 'ach-comb-first', name: 'Thợ Ghép Chữ', desc: 'Ghép đúng 5 từ Kanji trong Kanji Combination', icon: '🧩', coinReward: 25, check: s => (s.combinationStats?.totalSolved || 0) >= 5 },
    { id: 'ach-comb-master', name: 'Bậc Thầy Hợp Tự', desc: 'Đạt ≥90% ở mức Thử thách hoặc Cao thủ', icon: '🏅', coinReward: 50, check: s => (s.combinationStats?.highDifficultyClearCount || 0) >= 1 },
    { id: 'ach-radical-master', name: 'Kiến Trúc Sư Bộ Thủ', desc: 'Hoàn thành vòng Radical Puzzle xác minh KanjiVG', icon: '🧱', coinReward: 30, check: s => (s.kanjiGamesStats?.radicalSessions || 0) >= 1 },
    { id: 'ach-boss-slayer', name: 'Chiến Binh Diệt Trùm', desc: 'Đánh bại Thủ vệ vùng JLPT trong Kanji Battle', icon: '⚔️', coinReward: 50, check: s => (s.kanjiGamesStats?.bossesDefeated || 0) >= 1 },
    { id: 'ach-vocab-explorer', name: 'Chinh Phục Từ Vựng', desc: 'Hoàn thành 2 vòng game trong Vocabulary World', icon: '🎧', coinReward: 35, check: s => (s.vocabGamesStats?.sessionsCompleted || 0) >= 2 },
    { id: 'ach-grammar-knight', name: 'Hiệp Sĩ Ngữ Pháp', desc: 'Hoàn thành 2 vòng game trong Grammar Arena', icon: '🏛️', coinReward: 40, check: s => (s.grammarGamesStats?.sessionsCompleted || 0) >= 2 }
  ]);

  function getDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getYesterdayKey(date = new Date()) {
    const prev = new Date(date.getTime() - 86400000);
    return getDateKey(prev);
  }

  function evaluateStreak(streakState, now = new Date()) {
    const today = getDateKey(now);
    const yesterday = getYesterdayKey(now);
    const prev = streakState || { count: 0, lastDate: '', freezeTokens: 0 };

    if (prev.lastDate === today) {
      return { ...prev, incremented: false };
    }
    if (prev.lastDate === yesterday) {
      return { count: (prev.count || 0) + 1, lastDate: today, freezeTokens: prev.freezeTokens || 0, incremented: true };
    }
    // Check if freeze token saves a 1-day gap
    const twoDaysAgo = getDateKey(new Date(now.getTime() - 2 * 86400000));
    if (prev.lastDate === twoDaysAgo && (prev.freezeTokens || 0) > 0) {
      return { count: (prev.count || 0) + 1, lastDate: today, freezeTokens: prev.freezeTokens - 1, incremented: true, usedFreeze: true };
    }
    return { count: 1, lastDate: today, freezeTokens: prev.freezeTokens || 0, incremented: true };
  }

  /**
   * Builds 3 genuine Daily Quests — all start at 0% until the player completes real actions!
   */
  function buildDailyQuests(dailyStats = {}) {
    const xpToday = Math.max(0, Number(dailyStats.xp) || 0);
    const qToday = Math.max(0, Number(dailyStats.questions) || 0);
    const revToday = Math.max(0, Number(dailyStats.reviews) || 0);

    const quests = [
      {
        id: 'dq-xp',
        icon: '⚡',
        title: 'Tích lũy 40 XP hôm nay',
        current: Math.min(40, xpToday),
        target: 40,
        rewardCoins: 15,
        completed: xpToday >= 40
      },
      {
        id: 'dq-questions',
        icon: '🎯',
        title: 'Hoàn thành 10 câu học hoặc game',
        current: Math.min(10, qToday),
        target: 10,
        rewardCoins: 20,
        completed: qToday >= 10
      },
      {
        id: 'dq-review',
        icon: '🛡️',
        title: 'Hoàn thành 1 phiên ôn tập / luyện đọc',
        current: Math.min(1, revToday),
        target: 1,
        rewardCoins: 25,
        completed: revToday >= 1
      }
    ];

    const completedCount = quests.filter(q => q.completed).length;
    return {
      quests,
      completedCount,
      totalCount: quests.length,
      percent: Math.round((completedCount / quests.length) * 100)
    };
  }

  function evaluateAchievements(snapshot) {
    return ACHIEVEMENTS.map(a => ({
      id: a.id,
      name: a.name,
      desc: a.desc,
      icon: a.icon,
      coinReward: a.coinReward,
      unlocked: Boolean(a.check(snapshot || {}))
    }));
  }

  function calculateCoinsForSession(grantedXp, accuracy = 1) {
    if (grantedXp <= 0) return 0;
    return Math.max(2, Math.round(grantedXp * 0.4 * Math.max(0.5, accuracy)));
  }

  return {
    ACHIEVEMENTS,
    getDateKey,
    evaluateStreak,
    buildDailyQuests,
    evaluateAchievements,
    calculateCoinsForSession
  };
});
