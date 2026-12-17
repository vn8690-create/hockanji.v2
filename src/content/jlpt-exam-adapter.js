/**
 * KANJI QUEST — Reading & JLPT Exam Content Adapter (Read-Only)
 * Preserves 100% authentic JLPT N5-N1 mock exam structures, quotas, timers,
 * intact passage grouping (passageId), and unified reading passages.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.JLPTAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const READING_FILES = Object.freeze({
    N5: ['reading/n5.json', 'reading/n5_extended.json'],
    N4: ['reading/n4.json', 'reading/n4_extended.json'],
    N3: ['reading/n3.json'],
    N2: ['reading/n2.json'],
    N1: ['reading/n1.json']
  });

  const JLPT_BLUEPRINTS = Object.freeze({
    N5: {
      level: 'N5',
      title: 'Đề thi thử JLPT N5 chuẩn',
      badge: '43 câu/10 Mondai/60 phút',
      questionCount: 43,
      mondaiCount: 10,
      minutes: 60,
      hasListening: false,
      sets: [{ id: 'standard', label: 'Đề xoay vòng chuẩn N5' }],
      files: ['n5_mock_july_style.json', 'n5_mock_bank_extra.json'],
      quotas: {
        '文字・語彙｜問題1　漢字の読み方': 7,
        '文字・語彙｜問題2　漢字表記': 5,
        '文字・語彙｜問題3　文脈規定': 6,
        '文字・語彙｜問題4　言い換え類義': 3,
        '文法｜問題1　文の文法': 9,
        '文法｜問題2　文の組み立て': 4,
        '文法｜問題3　文章の文法': 4,
        '読解｜問題4　内容理解（短文）': 2,
        '読解｜問題5　内容理解（中文）': 2,
        '読解｜問題6　情報検索': 1
      }
    },
    N4: {
      level: 'N4',
      title: 'Đề thi thử JLPT N4 chuẩn',
      badge: '57 câu/11 Mondai/80 phút',
      questionCount: 57,
      mondaiCount: 11,
      minutes: 80,
      hasListening: false,
      sets: [{ id: 'standard', label: 'Đề xoay vòng chuẩn N4 (5 vòng)' }],
      files: ['n4_mock_official_bank.json', 'n4_mock_set02_bank.json', 'n4_mock_set03_bank.json'],
      quotas: {
        '文字・語彙｜問題1　漢字の読み方': 7,
        '文字・語彙｜問題2　漢字表記': 5,
        '文字・語彙｜問題3　文脈規定': 8,
        '文字・語彙｜問題4　言い換え類義': 4,
        '文字・語彙｜問題5　用法': 4,
        '文法｜問題1　文の文法': 13,
        '文法｜問題2　文の組み立て': 4,
        '文法｜問題3　文章の文法': 4,
        '読解｜問題4　内容理解（短文）': 3,
        '読解｜問題5　内容理解（中文）': 3,
        '読解｜問題6　情報検索': 2
      }
    },
    N3: {
      level: 'N3',
      title: 'Đề thi thử JLPT N3 chuẩn',
      badge: '74 câu/12 Mondai/100 phút',
      questionCount: 74,
      mondaiCount: 12,
      minutes: 100,
      hasListening: false,
      sets: [
        { id: '01', label: 'N3-01 (74 câu · 100 phút)', file: 'n3_mock_01.json' },
        { id: '02', label: 'N3-02 (74 câu · 100 phút)', file: 'n3_mock_02.json' }
      ],
      files: ['n3_mock_01.json', 'n3_mock_02.json']
    },
    N2: {
      level: 'N2',
      title: 'Đề thi thử JLPT N2 chuẩn',
      badge: '71 câu/14 Mondai/105 phút',
      questionCount: 71,
      mondaiCount: 14,
      minutes: 105,
      hasListening: false,
      sets: [
        { id: 's01', label: 'N2 Core 01 + Đọc hiểu R01', coreFile: 'n2_mock_verified_core.json', readingFile: 'n2_mock_beta_reading.json' },
        { id: 's02', label: 'N2 Core 02 + Đọc hiểu Set 02', coreFile: 'n2_mock_set02_core.json', readingFile: 'n2_mock_set02_reading.json' },
        { id: 's03', label: 'N2 Core 01 + Đọc hiểu R03', coreFile: 'n2_mock_verified_core.json', readingFile: 'n2_mock_reading_r03.json' }
      ],
      files: ['n2_mock_verified_core.json', 'n2_mock_beta_reading.json']
    },
    N1: {
      level: 'N1',
      title: 'Đề thi thử JLPT N1 chuẩn (8 bộ đề)',
      badge: '68 câu/13 Mondai/110 phút',
      questionCount: 68,
      mondaiCount: 13,
      minutes: 110,
      hasListening: false,
      sets: [
        { id: '01', label: 'N1 Beta 01 (68 câu · 110 phút)', file: 'n1_mock_01.json' },
        { id: '02', label: 'N1 Beta 02 (68 câu · 110 phút)', file: 'n1_mock_02.json' },
        { id: '03', label: 'N1 Beta 03 (68 câu · 110 phút)', file: 'n1_mock_03.json' },
        { id: '04', label: 'N1 Beta 04 (68 câu · 110 phút)', file: 'n1_mock_04.json' },
        { id: '05', label: 'N1 Beta 05 (68 câu · 110 phút)', file: 'n1_mock_05.json' },
        { id: '06', label: 'N1 Thực chiến 06 (68 câu · 110 phút)', moduleKey: 'N1Mock06Expansion' },
        { id: '07', label: 'N1 Thực chiến 07 (68 câu · 110 phút)', moduleKey: 'N1Mock07Expansion' },
        { id: '08', label: 'N1 Thực chiến 08 (68 câu · 110 phút · Mới)', moduleKey: 'N1Mock08Expansion' }
      ],
      files: ['n1_mock_01.json', 'n1_mock_02.json', 'n1_mock_03.json', 'n1_mock_04.json', 'n1_mock_05.json']
    }
  });

  function stripRubyForTts(html) {
    return String(html || '')
      .replace(/<rt[^>]*>.*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>.*?<\/rp>/gi, '')
      .replace(/<(?:br\s*\/?|\/p|\/div)>/gi, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function fisherYates(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shuffleOptionsPreserveAnswer(options, answerIndex) {
    const tagged = options.map((opt, idx) => ({ text: opt, isAnswer: idx === answerIndex }));
    const shuffled = fisherYates(tagged);
    return {
      options: shuffled.map(x => x.text),
      answerIndex: shuffled.findIndex(x => x.isAnswer)
    };
  }

  function detectSkillBucket(sectionTitle) {
    const s = String(sectionTitle || '');
    if (s.includes('読解')) return 'reading';
    if (s.includes('文法')) return 'grammar';
    if (s.includes('漢字')) return 'kanji';
    return 'vocab';
  }

  function unpackFixedSectionExam(rawExam, level) {
    const questions = [];
    const sections = Array.isArray(rawExam?.sections) ? rawExam.sections : [];
    let qNumber = 0;

    sections.forEach((sec, sIdx) => {
      const sectionName = sec.id || sec.name || sec.title || `Section ${sIdx + 1}`;
      const instruction = sec.instruction || '';
      const groups = Array.isArray(sec.groups) ? sec.groups : [];

      groups.forEach((grp, gIdx) => {
        const passageHtml = grp.passage || grp.text || '';
        const passageId = grp.id || (passageHtml ? `${rawExam.code || level}-s${sIdx}-g${gIdx}` : '');
        const grpQs = Array.isArray(grp.questions) ? grp.questions : [];

        grpQs.forEach((qTuple, qIdx) => {
          qNumber++;
          const isArr = Array.isArray(qTuple);
          const prompt = isArr ? qTuple[0] : (qTuple.question || '');
          const rawOpts = isArr ? qTuple[1] : (qTuple.options || []);
          const rawAns = isArr ? qTuple[2] : (qTuple.answer ?? 0);
          const explanation = isArr ? (qTuple[3] || '') : (qTuple.explanation || '');
          const shuffled = shuffleOptionsPreserveAnswer(rawOpts, rawAns);

          questions.push({
            id: `exam:${level.toLowerCase()}:${rawExam.code || 'set'}:q${String(qNumber).padStart(2, '0')}`,
            number: qNumber,
            level,
            section: sectionName,
            skill: detectSkillBucket(sectionName),
            instruction,
            passageId,
            passageHtml,
            questionHtml: prompt,
            options: shuffled.options,
            answerIndex: shuffled.answerIndex,
            explanationVi: explanation
          });
        });
      });
    });

    return {
      code: rawExam.code || `${level}-FIXED`,
      level,
      minutes: rawExam.minutes || JLPT_BLUEPRINTS[level].minutes,
      notice: rawExam.notice || '',
      questions
    };
  }

  function assembleFlatQuotaExam(rawItems, level, code, quotas) {
    // Preserve contiguous passageId groups while fulfilling exact Mondai quotas
    const bySection = new Map();
    rawItems.forEach(item => {
      const sec = item.section || 'General';
      if (!bySection.has(sec)) bySection.set(sec, []);
      bySection.get(sec).push(item);
    });

    const selected = [];
    let qNumber = 0;

    for (const [sec, needed] of Object.entries(quotas)) {
      const pool = bySection.get(sec) || [];
      // Group items by passageId to NEVER split reading/text-grammar passages
      const groups = [];
      const passageBuckets = new Map();
      for (const item of pool) {
        if (item.passageId) {
          if (!passageBuckets.has(item.passageId)) {
            const bucket = [];
            passageBuckets.set(item.passageId, bucket);
            groups.push(bucket);
          }
          passageBuckets.get(item.passageId).push(item);
        } else {
          groups.push([item]);
        }
      }

      let picked = [];
      for (const grp of groups) {
        if (picked.length + grp.length <= needed) {
          picked.push(...grp);
        }
        if (picked.length === needed) break;
      }

      picked.forEach(item => {
        qNumber++;
        const shuffled = shuffleOptionsPreserveAnswer(item.options || [], item.answer ?? 0);
        selected.push({
          id: `exam:${level.toLowerCase()}:${item.id || qNumber}`,
          number: qNumber,
          level,
          section: sec,
          skill: detectSkillBucket(sec),
          instruction: item.instruction || '',
          passageId: item.passageId || '',
          passageHtml: item.passage || '',
          questionHtml: item.question || '',
          options: shuffled.options,
          answerIndex: shuffled.answerIndex,
          explanationVi: item.explanation || ''
        });
      });
    }

    return {
      code,
      level,
      minutes: JLPT_BLUEPRINTS[level].minutes,
      notice: 'Đề luyện tập theo định mức JLPT chuẩn (chưa bao gồm phần Nghe hiểu 聴解).',
      questions: selected
    };
  }

  function resolveMultiExpansion() {
    if (typeof globalThis !== 'undefined' && globalThis.KanjiQuest && globalThis.KanjiQuest.MultiLevelExpansion) {
      return globalThis.KanjiQuest.MultiLevelExpansion;
    }
    if (typeof require === 'function') {
      try {
        return require('./multi-level-expansion.js');
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  function createJLPTAdapter(registry) {
    const readingCache = new Map();

    async function getReadingByLevel(level) {
      const lvlUpper = String(level || 'N5').toUpperCase();
      if (readingCache.has(lvlUpper)) return readingCache.get(lvlUpper);
      const files = READING_FILES[lvlUpper] || [];
      const loaded = await Promise.all(files.map(f => registry.loadJson(f).catch(() => [])));
      const passages = [];
      const seenIds = new Set();
      loaded.forEach((arr, fileIdx) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((item, idx) => {
          const rawId = item.id || `r-${fileIdx}-${idx + 1}`;
          seenIds.add(rawId);
          passages.push({
            id: `read:${lvlUpper.toLowerCase()}:${rawId}`,
            legacyKey: `${lvlUpper.toLowerCase()}-${rawId}`,
            level: lvlUpper,
            type: item.type || 'Đọc hiểu',
            title: item.title || `Bài đọc ${idx + 1}`,
            summary: item.summary || '',
            minutes: item.minutes || 3,
            passageHtml: item.passage || '',
            passagePlainForTts: stripRubyForTts(item.passage || ''),
            translationVi: item.translation || '',
            questions: Array.isArray(item.questions) ? item.questions : [],
            sourceRef: `${files[fileIdx]}#${idx}`
          });
        });
      });

      const multiExp = resolveMultiExpansion();
      const extraReadings = Array.isArray(multiExp?.EXTRA_READINGS?.[lvlUpper]) ? multiExp.EXTRA_READINGS[lvlUpper] : [];
      extraReadings.forEach((item, idx) => {
        const rawId = item.id || `rx-${idx + 1}`;
        if (seenIds.has(rawId)) return;
        seenIds.add(rawId);
        passages.push({
          id: `read:${lvlUpper.toLowerCase()}:${rawId}`,
          legacyKey: `${lvlUpper.toLowerCase()}-${rawId}`,
          level: lvlUpper,
          type: item.type || 'Đọc hiểu',
          title: item.title || `Bài đọc mở rộng ${idx + 1}`,
          summary: item.summary || '',
          minutes: item.minutes || 6,
          passageHtml: item.passage || '',
          passagePlainForTts: stripRubyForTts(item.passage || ''),
          translationVi: item.translation || '',
          questions: Array.isArray(item.questions) ? item.questions : [],
          isExpansion: true,
          sourceRef: `multi-level-expansion.js#${idx}`
        });
      });

      readingCache.set(lvlUpper, passages);
      return passages;
    }

    async function loadExam(level, setId) {
      const lvlUpper = String(level || 'N5').toUpperCase();
      const bp = JLPT_BLUEPRINTS[lvlUpper];
      if (!bp) throw new Error(`Không hỗ trợ cấp độ JLPT ${lvlUpper}`);

      if (lvlUpper === 'N1' || lvlUpper === 'N3') {
        const setObj = bp.sets.find(s => s.id === setId) || bp.sets[0];
        let raw = null;
        if (setObj.moduleKey) {
          if (typeof globalThis !== 'undefined' && globalThis.KanjiQuest && globalThis.KanjiQuest[setObj.moduleKey]) {
            raw = globalThis.KanjiQuest[setObj.moduleKey];
          } else if (typeof require === 'function') {
            if (setObj.moduleKey === 'N1Mock06Expansion') {
              raw = require('./n1-mock-06-expansion.js');
            } else if (setObj.moduleKey === 'N1Mock07Expansion') {
              raw = require('./n1-mock-07-expansion.js');
            } else if (setObj.moduleKey === 'N1Mock08Expansion') {
              raw = require('./n1-mock-08-expansion.js');
            }
          }
        }
        if (!raw && setObj.file) {
          raw = await registry.loadJson(setObj.file);
        }
        if (!raw) throw new Error(`Không nạp được bộ đề ${lvlUpper}/${setObj.id}`);
        return unpackFixedSectionExam(raw, lvlUpper);
      }

      if (lvlUpper === 'N2') {
        const setObj = bp.sets.find(s => s.id === setId) || bp.sets[0];
        const [core, reading] = await Promise.all([
          registry.loadJson(setObj.coreFile),
          registry.loadJson(setObj.readingFile)
        ]);
        const combined = [...(Array.isArray(core) ? core : []), ...(Array.isArray(reading) ? reading : [])];
        const questions = combined.map((item, idx) => {
          const shuffled = shuffleOptionsPreserveAnswer(item.options || [], item.answer ?? 0);
          return {
            id: `exam:n2:${item.id || idx + 1}`,
            number: idx + 1,
            level: 'N2',
            section: item.section || '',
            skill: detectSkillBucket(item.section),
            instruction: item.instruction || '',
            passageId: item.passageId || '',
            passageHtml: item.passage || '',
            questionHtml: item.question || '',
            options: shuffled.options,
            answerIndex: shuffled.answerIndex,
            explanationVi: item.explanation || ''
          };
        });
        return {
          code: `N2-${setObj.id.toUpperCase()}`,
          level: 'N2',
          minutes: bp.minutes,
          notice: 'Đề luyện tập JLPT N2 chuẩn 71 câu / 14 Mondai / 105 phút.',
          questions
        };
      }

      if (lvlUpper === 'N5') {
        const primary = await registry.loadJson('n5_mock_july_style.json');
        return assembleFlatQuotaExam(primary, 'N5', 'N5-STANDARD', bp.quotas);
      }

      if (lvlUpper === 'N4') {
        const primary = await registry.loadJson('n4_mock_official_bank.json');
        return assembleFlatQuotaExam(primary, 'N4', 'N4-STANDARD', bp.quotas);
      }

      throw new Error(`Không tải được đề ${lvlUpper}`);
    }

    return {
      READING_FILES,
      JLPT_BLUEPRINTS,
      stripRubyForTts,
      getReadingByLevel,
      loadExam
    };
  }

  return {
    READING_FILES,
    JLPT_BLUEPRINTS,
    stripRubyForTts,
    unpackFixedSectionExam,
    assembleFlatQuotaExam,
    createJLPTAdapter
  };
});
