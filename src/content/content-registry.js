/**
 * KANJI QUEST — Content Registry (Read-Only Data Layer)
 * Loads the 49 original JSON files without ever mutating them.
 * Tracks academic/content anomalies in a read-only verification queue.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.ContentRegistry = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const DATA_VERSION = '20261209-kq-m2';

  const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

  const LEVEL_REGIONS = {
    N5: {
      level: 'N5',
      code: 'n5',
      nameVi: 'Làng Hoa Anh Đào',
      nameJa: '桜の里',
      subtitleVi: 'Khởi đầu nền tảng sơ cấp',
      accentVar: '--region-n5',
      icon: 'sakura',
      examSummary: '43 câu/10 Mondai/60 phút',
      examMinutes: 60,
      examQuestions: 43
    },
    N4: {
      level: 'N4',
      code: 'n4',
      nameVi: 'Phố Cổ Kyoto',
      nameJa: '古都の道',
      subtitleVi: 'Mở rộng giao tiếp & ngữ pháp sơ trung cấp',
      accentVar: '--region-n4',
      icon: 'torii',
      examSummary: '57 câu/11 Mondai/80 phút',
      examMinutes: 80,
      examQuestions: 57
    },
    N3: {
      level: 'N3',
      code: 'n3',
      nameVi: 'Cảng Biển Yokohama',
      nameJa: '青海の港',
      subtitleVi: 'Cầu nối trung cấp & đọc hiểu đời sống',
      accentVar: '--region-n3',
      icon: 'wave',
      examSummary: '74 câu/12 Mondai/100 phút',
      examMinutes: 100,
      examQuestions: 74
    },
    N2: {
      level: 'N2',
      code: 'n2',
      nameVi: 'Đỉnh Núi Phú Sĩ',
      nameJa: '富士の峰',
      subtitleVi: 'Tiếng Nhật công việc & báo chí trung cao cấp',
      accentVar: '--region-n2',
      icon: 'fuji',
      examSummary: '71 câu/14 Mondai/105 phút',
      examMinutes: 105,
      examQuestions: 71
    },
    N1: {
      level: 'N1',
      code: 'n1',
      nameVi: 'Hoàng Thành Ánh Trăng',
      nameJa: '月光の城',
      subtitleVi: 'Chinh phục đỉnh cao học thuật & nghị luận',
      accentVar: '--region-n1',
      icon: 'moon',
      examSummary: '68 câu/13 Mondai/110 phút',
      examMinutes: 110,
      examQuestions: 68
    }
  };

  // Academic & content anomalies detected in M0 audit — tracked read-only for Owner review.
  // Original JSON files are NEVER modified automatically.
  const PENDING_VERIFICATION_ISSUES = Object.freeze([
    {
      id: 'issue-n1-mock-01-q1',
      file: 'n1_mock_01.json',
      severity: 'high',
      category: 'reading_accuracy',
      summary: 'Câu 1 chấm 懸念 là けんねん (index 1) thay vì cách đọc chuẩn けねん (index 0). Chưa tự động sửa.'
    },
    {
      id: 'issue-n5-vocab-test-leaks',
      file: 'n5_vocab_test.json',
      severity: 'high',
      category: 'answer_leak',
      summary: '31/40 câu lộ đáp án ngay trong ngoặc của đề bài; đã loại khỏi mọi game mode.'
    },
    {
      id: 'issue-n3-n1-grammar-vn-leaks',
      file: 'n3_grammar.json / n2_grammar.json / n1_grammar.json',
      severity: 'high',
      category: 'corrupted_example',
      summary: '14 câu ví dụ tiếng Nhật bị trộn tiếng Việt/Romaji; GrammarAdapter tự động cô lập khỏi mini-game.'
    },
    {
      id: 'issue-n5-grammar-strike-tag',
      file: 'n5_grammar.json',
      severity: 'low',
      category: 'html_markup',
      summary: 'Mục 0 (～ は ～) dùng thẻ <s>ベトナム人</s>; Adapter chuẩn hóa hiển thị mà không sửa JSON.'
    },
    {
      id: 'issue-kanji-duplicates-none',
      file: 'n4.json / n3.json / n2.json / n1.json',
      severity: 'medium',
      category: 'duplicates_and_none',
      summary: '278 chuỗi "None" và 124 dòng Kanji trùng ở N3–N1; KanjiAdapter lọc & gộp chỉ-đọc lúc chạy.'
    }
  ]);

  function createRegistry(customLoader) {
    const rawCache = new Map();
    const pendingFetches = new Map();
    const runtimeIssues = [];

    async function loadJson(relativePath) {
      const cleanPath = String(relativePath).replace(/^\.\//, '');
      if (rawCache.has(cleanPath)) {
        return rawCache.get(cleanPath);
      }
      if (pendingFetches.has(cleanPath)) {
        return pendingFetches.get(cleanPath);
      }

      const promise = (async () => {
        let data;
        if (typeof customLoader === 'function') {
          data = await customLoader(cleanPath);
        } else {
          const url = `./${cleanPath}?v=${DATA_VERSION}`;
          const res = await fetch(url);
          if (!res.ok) {
            throw new Error(`Không tải được tệp dữ liệu ${cleanPath} (HTTP ${res.status})`);
          }
          data = await res.json();
        }
        rawCache.set(cleanPath, data);
        return data;
      })();

      pendingFetches.set(cleanPath, promise);
      try {
        return await promise;
      } finally {
        pendingFetches.delete(cleanPath);
      }
    }

    function recordRuntimeIssue(issue) {
      if (!issue || !issue.id) return;
      if (!runtimeIssues.some(x => x.id === issue.id)) {
        runtimeIssues.push(Object.freeze({ ...issue }));
      }
    }

    function getPendingVerificationIssues() {
      return [...PENDING_VERIFICATION_ISSUES, ...runtimeIssues];
    }

    function clearCache() {
      rawCache.clear();
      pendingFetches.clear();
    }

    return {
      DATA_VERSION,
      LEVELS,
      LEVEL_REGIONS,
      loadJson,
      recordRuntimeIssue,
      getPendingVerificationIssues,
      clearCache
    };
  }

  return {
    DATA_VERSION,
    LEVELS,
    LEVEL_REGIONS,
    PENDING_VERIFICATION_ISSUES,
    createRegistry
  };
});
