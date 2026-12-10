/**
 * KANJI QUEST — Offline-First Storage Service (M2 Non-Destructive Layer)
 * STRICT DATA SAFETY RULES:
 *  - Reads all 21 legacy Hockanji V2 localStorage keys safely
 *  - NEVER deletes or overwrites legacy localStorage keys
 *  - Persists Kanji Quest shadow state ONLY under `kq_v2_state` & `kq_v2_theme`
 *  - Provides dry-run migration preview (`previewMigration()`) without destructive migration
 *  - Zero Supabase code in Milestone 2 (100% Guest Offline Mode)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.StorageService = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const KQ_STATE_KEY = 'kq_v2_state';
  const KQ_THEME_KEY = 'kq_v2_theme';
  const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1'];

  function safeJsonParse(raw, fallback) {
    if (!raw || typeof raw !== 'string') return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function createMemoryStorage() {
    const map = new Map();
    return {
      getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => { map.set(k, String(v)); },
      removeItem: k => { map.delete(k); },
      key: i => [...map.keys()][i] ?? null,
      get length() { return map.size; }
    };
  }

  function createStorageService(backingStore) {
    const store = backingStore || (typeof localStorage !== 'undefined' ? localStorage : createMemoryStorage());

    function getAllKeys() {
      const keys = [];
      for (let i = 0; i < (store.length || 0); i++) {
        const k = store.key(i);
        if (k) keys.push(k);
      }
      return keys;
    }

    /**
     * Strictly read-only inspection of all 21 legacy Hockanji V2 localStorage key patterns.
     */
    function readLegacySnapshot() {
      const legacyXp = parseInt(store.getItem('kanji_pure_xp') || '0', 10) || 0;
      const legacyProfile = safeJsonParse(store.getItem('jlpt_user_profile'), null);
      const legacyStreak = safeJsonParse(store.getItem('jlpt_learning_streak'), { count: 0, lastDate: '' });
      const legacyDaily = safeJsonParse(store.getItem('jlpt_daily_mission'), { date: '', xp: 0, questions: 0, reviews: 0 });
      const readingCompletedMap = safeJsonParse(store.getItem('reading_completed'), {});

      const kanjiProgress = {};
      const grammarProgress = {};
      const vocabMastered = {};
      const legacyVocabWrongByLevel = {};
      const legacyMistakesByLevel = {};
      const testStats = {};
      const readingStats = {};
      const pausedExams = {};
      const readingCompletedByLevel = {};

      for (const lvl of LEVELS) {
        kanjiProgress[lvl] = parseInt(store.getItem(`tien_do_${lvl}`) || '0', 10) || 0;
        grammarProgress[lvl] = parseInt(store.getItem(`tien_do_${lvl}_grammar`) || '0', 10) || 0;
        vocabMastered[lvl] = safeJsonParse(store.getItem(`${lvl}_vocab_mastered`), []);
        legacyVocabWrongByLevel[lvl] = safeJsonParse(store.getItem(`${lvl}_vocab_wrong`), []);
        legacyMistakesByLevel[lvl] = safeJsonParse(store.getItem(`${lvl}_mistake_bank`), []);
        testStats[lvl] = safeJsonParse(store.getItem(`${lvl}_test_stats`), {});
        readingStats[lvl] = safeJsonParse(store.getItem(`${lvl}_reading_stats`), null);
        pausedExams[lvl] = safeJsonParse(store.getItem(`jlpt_paused_exam_${lvl}`), null);
        readingCompletedByLevel[lvl] = Object.keys(readingCompletedMap).filter(
          k => k.startsWith(`${lvl}-`) && readingCompletedMap[k]
        );
      }

      const writtenKanji = getAllKeys()
        .filter(k => k.startsWith('writing_done_') && store.getItem(k) === '1')
        .map(k => k.slice('writing_done_'.length));

      return {
        xp: legacyXp,
        profile: legacyProfile,
        streak: legacyStreak,
        daily: legacyDaily,
        kanjiProgress,
        grammarProgress,
        vocabMastered,
        legacyVocabWrongByLevel,
        legacyMistakesByLevel,
        testStats,
        readingStats,
        readingCompletedMap,
        readingCompletedByLevel,
        pausedExams,
        writtenKanji
      };
    }

    function readKqShadowState() {
      const defaults = {
        schemaVersion: 2,
        migrationExecuted: false,
        activeLevel: 'N5',
        profileOverride: null,
        addedXp: 0,
        coins: 0,
        streakOverride: null,
        dailyOverlay: { date: '', xp: 0, questions: 0, reviews: 0 },
        claimedSessionKeys: [],
        extraVocabMastered: { n5: [], n4: [], n3: [], n2: [], n1: [] },
        extraReadingCompleted: [],
        srsItems: {},
        lastActivity: null,
        muted: false,
        combinationStats: {
          sessionsCompleted: 0,
          totalSolved: 0,
          totalRounds: 0,
          bestAccuracyPct: 0,
          bestCombo: 0,
          highDifficultyClearCount: 0,
          masteredIds: [],
          byLevel: {},
          recentHistory: []
        },
        pausedCombination: null,
        dailyTargetCounts: { date: '', counts: {} },
        kanjiGamesStats: {
          radicalSessions: 0,
          readingSessions: 0,
          memorySessions: 0,
          writingPassed: 0,
          bossesDefeated: 0,
          defeatedBossLevels: []
        },
        vocabGamesStats: {
          sessionsCompleted: 0,
          byMode: { match: 0, listen: 0, fill: 0, memory: 0, complete: 0 }
        },
        grammarGamesStats: {
          sessionsCompleted: 0,
          byMode: { builder: 0, particle: 0, quiz: 0, mistake: 0, conversation: 0 }
        },
        claimedDailyQuests: [],
        claimedAchievements: [],
        gameHistory: [],
        syncQueue: [],
        supabaseConfig: { url: '', anonKey: '' },
        supabaseAuth: null,
        lastSyncedAt: '',
        extraWrittenKanji: []
      };
      const saved = safeJsonParse(store.getItem(KQ_STATE_KEY), null);
      if (!saved || typeof saved !== 'object') return defaults;
      return {
        ...defaults,
        ...saved,
        dailyOverlay: { ...defaults.dailyOverlay, ...(saved.dailyOverlay || {}) },
        extraVocabMastered: { ...defaults.extraVocabMastered, ...(saved.extraVocabMastered || {}) },
        combinationStats: { ...defaults.combinationStats, ...(saved.combinationStats || {}) },
        dailyTargetCounts: { ...defaults.dailyTargetCounts, ...(saved.dailyTargetCounts || {}) },
        kanjiGamesStats: { ...defaults.kanjiGamesStats, ...(saved.kanjiGamesStats || {}) },
        vocabGamesStats: {
          ...defaults.vocabGamesStats,
          ...(saved.vocabGamesStats || {}),
          byMode: { ...defaults.vocabGamesStats.byMode, ...(saved.vocabGamesStats?.byMode || {}) }
        },
        grammarGamesStats: {
          ...defaults.grammarGamesStats,
          ...(saved.grammarGamesStats || {}),
          byMode: { ...defaults.grammarGamesStats.byMode, ...(saved.grammarGamesStats?.byMode || {}) }
        },
        supabaseConfig: { ...defaults.supabaseConfig, ...(saved.supabaseConfig || {}) }
      };
    }

    function writeKqShadowState(nextState) {
      // ONLY writes to kq_v2_state — NEVER writes to any of the 21 legacy keys!
      store.setItem(KQ_STATE_KEY, JSON.stringify(nextState));
      return nextState;
    }

    /**
     * Unified non-destructive merged snapshot combining legacy V2 localStorage + Kanji Quest shadow state.
     */
    function getMergedSnapshot(todayKey) {
      const legacy = readLegacySnapshot();
      const kq = readKqShadowState();

      const profile = {
        id: legacy.profile?.id || 'GUEST-LOCAL',
        nickname: kq.profileOverride?.nickname || legacy.profile?.nickname || 'Lữ Khách Nhật Ngữ',
        avatar: kq.profileOverride?.avatar || legacy.profile?.avatar || '🦊',
        mode: kq.supabaseAuth?.accessToken ? 'cloud_synced' : 'guest_offline'
      };

      const totalXp = legacy.xp + (Number(kq.addedXp) || 0);
      const streakCount = Math.max(Number(legacy.streak?.count || 0), Number(kq.streakOverride?.count || 0));
      const streakLastDate = kq.streakOverride?.lastDate || legacy.streak?.lastDate || '';

      const legacyDailyMatches = todayKey && legacy.daily?.date === todayKey;
      const kqDailyMatches = todayKey && kq.dailyOverlay?.date === todayKey;
      const daily = {
        date: todayKey || kq.dailyOverlay?.date || legacy.daily?.date || '',
        xp: (legacyDailyMatches ? Number(legacy.daily.xp || 0) : 0) + (kqDailyMatches ? Number(kq.dailyOverlay.xp || 0) : 0),
        questions: (legacyDailyMatches ? Number(legacy.daily.questions || 0) : 0) + (kqDailyMatches ? Number(kq.dailyOverlay.questions || 0) : 0),
        reviews: (legacyDailyMatches ? Number(legacy.daily.reviews || 0) : 0) + (kqDailyMatches ? Number(kq.dailyOverlay.reviews || 0) : 0)
      };

      const vocabMastered = {};
      const readingCompletedByLevel = {};
      let vocabMasteredCount = 0;
      let readingCompletedCount = 0;
      let jlptAttempts = 0;

      for (const lvl of LEVELS) {
        const union = new Set([...(legacy.vocabMastered[lvl] || []), ...(kq.extraVocabMastered[lvl] || [])]);
        vocabMastered[lvl] = [...union];
        vocabMasteredCount += vocabMastered[lvl].length;

        const readUnion = new Set([
          ...(legacy.readingCompletedByLevel[lvl] || []),
          ...(kq.extraReadingCompleted || []).filter(k => k.startsWith(`${lvl}-`))
        ]);
        readingCompletedByLevel[lvl] = [...readUnion];
        readingCompletedCount += readingCompletedByLevel[lvl].length;

        jlptAttempts += Number(legacy.testStats[lvl]?.['thi-thu']?.attempts || 0);
      }

      return {
        profile,
        totalXp,
        legacyXp: legacy.xp,
        coins: Number(kq.coins || 0),
        streak: streakCount,
        streakState: { count: streakCount, lastDate: streakLastDate, freezeTokens: kq.streakOverride?.freezeTokens || 0 },
        daily,
        activeLevel: kq.activeLevel || 'N5',
        kanjiProgress: legacy.kanjiProgress,
        grammarProgress: legacy.grammarProgress,
        vocabMastered,
        vocabMasteredCount,
        readingCompletedByLevel,
        readingCompletedCount,
        writtenKanjiCount: new Set([...legacy.writtenKanji, ...(kq.extraWrittenKanji || [])]).size,
        jlptAttempts,
        legacyVocabWrongByLevel: legacy.legacyVocabWrongByLevel,
        legacyMistakesByLevel: legacy.legacyMistakesByLevel,
        testStats: legacy.testStats,
        readingStats: legacy.readingStats,
        pausedExams: legacy.pausedExams,
        srsItems: kq.srsItems || {},
        claimedSessionKeys: kq.claimedSessionKeys || [],
        claimedDailyQuests: kq.claimedDailyQuests || [],
        claimedAchievements: kq.claimedAchievements || [],
        gameHistory: kq.gameHistory || [],
        lastSyncedAt: kq.lastSyncedAt || '',
        lastActivity: kq.lastActivity,
        muted: Boolean(kq.muted),
        combinationStats: kq.combinationStats,
        pausedCombination: kq.pausedCombination,
        dailyTargetCounts: kq.dailyTargetCounts,
        kanjiGamesStats: kq.kanjiGamesStats,
        vocabGamesStats: kq.vocabGamesStats,
        grammarGamesStats: kq.grammarGamesStats,
        writtenKanjiList: [...new Set([...legacy.writtenKanji, ...(kq.extraWrittenKanji || [])])]
      };
    }

    /**
     * Dry-run migration preview (M2 requirement: adapter ready, NO destructive migration executed).
     */
    function previewMigration() {
      const legacy = readLegacySnapshot();
      const detectedKeys = getAllKeys().filter(k => k !== KQ_STATE_KEY && k !== KQ_THEME_KEY);
      return {
        destructiveExecuted: false,
        legacyKeyCount: detectedKeys.length,
        legacyKeys: detectedKeys,
        summary: {
          xp: legacy.xp,
          hasProfile: Boolean(legacy.profile?.id),
          streak: legacy.streak?.count || 0,
          vocabMasteredTotal: LEVELS.reduce((s, l) => s + legacy.vocabMastered[l].length, 0),
          vocabWrongTotal: LEVELS.reduce((s, l) => s + legacy.legacyVocabWrongByLevel[l].length, 0),
          mistakesTotal: LEVELS.reduce((s, l) => s + legacy.legacyMistakesByLevel[l].length, 0),
          readingCompletedTotal: LEVELS.reduce((s, l) => s + legacy.readingCompletedByLevel[l].length, 0),
          writtenKanjiTotal: legacy.writtenKanji.length,
          pausedExamsCount: LEVELS.filter(l => Boolean(legacy.pausedExams[l])).length
        }
      };
    }

    function updateShadow(mutator) {
      const current = readKqShadowState();
      const next = mutator({ ...current }) || current;
      return writeKqShadowState(next);
    }

    function getTheme() {
      const saved = store.getItem(KQ_THEME_KEY);
      return saved === 'twilight' ? 'twilight' : 'daylight';
    }

    function setTheme(theme) {
      const clean = theme === 'twilight' ? 'twilight' : 'daylight';
      store.setItem(KQ_THEME_KEY, clean);
      return clean;
    }

    return {
      KQ_STATE_KEY,
      KQ_THEME_KEY,
      readLegacySnapshot,
      readKqShadowState,
      getMergedSnapshot,
      previewMigration,
      updateShadow,
      getTheme,
      setTheme
    };
  }

  return {
    KQ_STATE_KEY,
    KQ_THEME_KEY,
    createMemoryStorage,
    createStorageService
  };
});
