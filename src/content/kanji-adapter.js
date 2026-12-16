/**
 * KANJI QUEST — Kanji Content Adapter (Read-Only)
 * Normalizes n5..n1.json + han_viet_map.json into canonical KanjiEntity objects.
 * - Filters literal "None" / "null" / "N/A" readings
 * - Deduplicates intra-level duplicates without modifying original JSON
 * - Assigns deterministic canonical IDs: kanji:U+XXXX
 * - Provides pinned KanjiVG stroke order reference (no unpinned @master)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.KanjiAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const KANJIVG_PINNED_REF = 'r20240807';
  const KANJIVG_BASE_URL = `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@${KANJIVG_PINNED_REF}/kanji/`;

  // Verified domain overrides mirrored from existing script.js SUA_KANJI_N1 (read-only runtime normalization)
  const N1_VERIFIED_NORMALIZATIONS = Object.freeze({
    '痕': { meaning: 'Ngấn (Vết tích, dấu vết)', onyomi: 'コン', kunyomi: 'あと', example: '痕跡 (Dấu vết), 傷痕 (Vết sẹo)' },
    '溝': { meaning: 'Cấu (Rãnh, khoảng cách)', onyomi: 'コウ', kunyomi: 'みぞ', example: '排水溝 (Rãnh thoát nước), 溝が深い (Khoảng cách sâu sắc)' },
    '厳': { meaning: 'Nghiêm (Nghiêm khắc, nghiêm ngặt)', onyomi: 'ゲン / ゴン', kunyomi: 'きび-しい / おごそ-か', example: '厳重 (Nghiêm ngặt), 厳しい (Nghiêm khắc)' },
    '鋭': { meaning: 'Nhuệ (Sắc bén, nhạy bén)', onyomi: 'エイ', kunyomi: 'するど-い', example: '鋭い指摘 (Nhận xét sắc bén), 鋭敏 (Nhạy bén)' },
    '脚': { meaning: 'Cước (Chân, kịch bản)', onyomi: 'キャク / キャ / カク', kunyomi: 'あし', example: '脚本 (Kịch bản), 三脚 (Chân máy)' },
    '錆': { meaning: 'Thương (Gỉ, han gỉ)', onyomi: 'ショウ', kunyomi: 'さび / さ-びる', example: '錆びる (Bị gỉ), 錆止め (Chống gỉ)' },
    '鍵': { meaning: 'Kiện (Chìa khóa, then chốt)', onyomi: 'ケン', kunyomi: 'かぎ', example: '鍵を掛ける (Khóa cửa), 問題解決の鍵 (Chìa khóa giải quyết vấn đề)' },
    '毀': { meaning: 'Hủy (Làm hư hại, phá hoại)', onyomi: 'キ', kunyomi: '', example: '名誉毀損 (Phỉ báng danh dự), 毀損 (Làm tổn hại)' },
    '蔽': { meaning: 'Tế (Che phủ, che giấu)', onyomi: 'ヘイ', kunyomi: 'おお-う', example: '隠蔽 (Che giấu), 遮蔽 (Che chắn)' },
    '掛': { meaning: 'Quải (Treo, mắc, đảm nhiệm)', onyomi: '', kunyomi: 'か-ける / か-かる / かかり', example: '壁に掛ける (Treo lên tường), 掛かり付け (Quen thuộc, thường lui tới)' },
    '湿': { meaning: 'Thấp (Ẩm, ẩm ướt)', onyomi: 'シツ / シュウ', kunyomi: 'しめ-る / しめ-す / うるお-う', example: '湿度 (Độ ẩm), 湿気 (Hơi ẩm)' },
    '枠': { meaning: '— (Khung, phạm vi)', onyomi: '', kunyomi: 'わく', example: '枠組み (Khuôn khổ), 予算の枠 (Hạn mức ngân sách)', isKokuji: true }
  });

  function isNoneLike(value) {
    const text = String(value ?? '').trim();
    return !text || /^(none|null|undefined|n\/a|không có|-|—)$/i.test(text);
  }

  function splitReadings(raw) {
    if (isNoneLike(raw)) return [];
    return String(raw)
      .split(/[,，、\/／]+/)
      .map(s => s.trim())
      .filter(s => s && !isNoneLike(s));
  }

  function parseMeaningAndHanViet(meaningRaw, char, hanVietMap) {
    const raw = String(meaningRaw || '').trim();
    const parenMatch = raw.match(/^([^(（]+?)\s*[（(]([^）)]+)[）)]/);
    let hvFromMeaning = '';
    let viMeaning = raw;

    if (parenMatch) {
      const head = parenMatch[1].trim();
      const inside = parenMatch[2].trim();
      if (!isNoneLike(head)) {
        hvFromMeaning = head.toUpperCase();
      }
      viMeaning = inside;
    }

    const mappedHv = hanVietMap && hanVietMap[char] ? String(hanVietMap[char]).trim().toUpperCase() : '';
    const isKokuji = char === '枠';
    const hanViet = isKokuji ? '' : (mappedHv || hvFromMeaning);

    return {
      hanViet,
      meaningVi: viMeaning || raw,
      rawMeaning: raw,
      isKokuji
    };
  }

  function parseExamples(exampleRaw) {
    const text = String(exampleRaw || '').trim();
    if (isNoneLike(text)) return [];
    return text
      .split(/[,，、]/)
      .map(part => {
        const m = part.trim().match(/^([^\s(（]+)\s*[（(]?([^）)]*)[）)]?$/);
        if (!m) return null;
        return {
          word: m[1].trim(),
          meaningVi: (m[2] || '').trim()
        };
      })
      .filter(item => item && item.word);
  }

  function toKanjiId(char) {
    const cp = char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
    return `kanji:U+${cp}`;
  }

  function toKanjiVgUrl(char) {
    const hex5 = char.codePointAt(0).toString(16).toLowerCase().padStart(5, '0');
    return `${KANJIVG_BASE_URL}${hex5}.svg`;
  }

  function normalizeLevelList(rawArray, level, hanVietMap = {}) {
    const lvlUpper = String(level || 'N5').toUpperCase();
    const lvlLower = lvlUpper.toLowerCase();
    const sourceFile = `${lvlLower}.json`;
    const byChar = new Map();
    let duplicateCount = 0;
    let noneFilteredCount = 0;

    if (!Array.isArray(rawArray)) {
      return { items: [], stats: { rawCount: 0, uniqueCount: 0, duplicateCount: 0, noneFilteredCount: 0 } };
    }

    rawArray.forEach((raw, idx) => {
      const char = String(raw?.kanji || raw?.chu || '').trim();
      if (!char) return;

      if (isNoneLike(raw.onyomi) && String(raw.onyomi || '').trim()) noneFilteredCount++;
      if (isNoneLike(raw.kunyomi) && String(raw.kunyomi || '').trim()) noneFilteredCount++;

      const effectiveRaw = (lvlLower === 'n1' && N1_VERIFIED_NORMALIZATIONS[char])
        ? { ...raw, ...N1_VERIFIED_NORMALIZATIONS[char] }
        : raw;

      const onyomi = splitReadings(effectiveRaw.onyomi);
      const kunyomi = splitReadings(effectiveRaw.kunyomi);
      const { hanViet, meaningVi, rawMeaning, isKokuji } = parseMeaningAndHanViet(effectiveRaw.meaning, char, hanVietMap);
      const examples = parseExamples(effectiveRaw.example);

      if (byChar.has(char)) {
        duplicateCount++;
        // Non-destructively merge extra examples & readings from duplicate rows
        const existing = byChar.get(char);
        for (const r of onyomi) {
          if (!existing.onyomi.includes(r)) existing.onyomi.push(r);
        }
        for (const r of kunyomi) {
          if (!existing.kunyomi.includes(r)) existing.kunyomi.push(r);
        }
        for (const ex of examples) {
          if (!existing.examples.some(e => e.word === ex.word)) {
            existing.examples.push(ex);
          }
        }
        existing.sourceRefs.push(`${sourceFile}#${idx}`);
        return;
      }

      byChar.set(char, {
        id: toKanjiId(char),
        char,
        codepoint: `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
        level: lvlUpper,
        hanViet,
        meaningVi,
        rawMeaning,
        isKokuji: Boolean(isKokuji),
        onyomi,
        kunyomi,
        examples,
        hasVerifiedRadical: false, // Radical dataset verified in M3 (KanjiVG + KRADFILE)
        strokeSvgUrl: toKanjiVgUrl(char),
        sourceRefs: [`${sourceFile}#${idx}`]
      });
    });

    const items = [...byChar.values()];
    return {
      items,
      stats: {
        rawCount: rawArray.length,
        baseUniqueCount: items.length,
        expansionCount: 0,
        uniqueCount: items.length,
        duplicateCount,
        noneFilteredCount
      }
    };
  }

  function resolveN1Expansion() {
    if (typeof globalThis !== 'undefined' && globalThis.KanjiQuest && globalThis.KanjiQuest.N1VerifiedExpansion) {
      return globalThis.KanjiQuest.N1VerifiedExpansion;
    }
    if (typeof require === 'function') {
      try {
        return require('./n1-verified-expansion.js');
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  function createKanjiAdapter(registry) {
    const levelCache = new Map();
    let hanVietPromise = null;

    async function getHanVietMap() {
      if (!hanVietPromise) {
        hanVietPromise = registry.loadJson('han_viet_map.json').catch(() => ({}));
      }
      return hanVietPromise;
    }

    async function getByLevel(level) {
      const lvlUpper = String(level || 'N5').toUpperCase();
      if (levelCache.has(lvlUpper)) return levelCache.get(lvlUpper);
      const [raw, hvMap] = await Promise.all([
        registry.loadJson(`${lvlUpper.toLowerCase()}.json`),
        getHanVietMap()
      ]);
      const normalized = normalizeLevelList(raw, lvlUpper, hvMap);

      if (lvlUpper === 'N1') {
        const exp = resolveN1Expansion();
        const extraList = Array.isArray(exp?.N1_EXTRA_KANJI) ? exp.N1_EXTRA_KANJI : [];
        if (extraList.length > 0) {
          const existingChars = new Set(normalized.items.map(k => k.char));
          let added = 0;
          extraList.forEach((rawExtra, idx) => {
            const char = String(rawExtra?.kanji || '').trim();
            if (!char || existingChars.has(char)) return;
            existingChars.add(char);
            const onyomi = splitReadings(rawExtra.onyomi);
            const kunyomi = splitReadings(rawExtra.kunyomi);
            const { hanViet, meaningVi, rawMeaning, isKokuji } = parseMeaningAndHanViet(rawExtra.meaning, char, hvMap);
            const examples = parseExamples(rawExtra.example);
            normalized.items.push({
              id: toKanjiId(char),
              char,
              codepoint: `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
              level: 'N1',
              hanViet,
              meaningVi,
              rawMeaning,
              isKokuji: Boolean(isKokuji),
              onyomi,
              kunyomi,
              examples,
              hasVerifiedRadical: false,
              strokeSvgUrl: toKanjiVgUrl(char),
              isExpansion: true,
              sourceRefs: [`n1-verified-expansion.js#${idx}`]
            });
            added++;
          });
          normalized.stats.expansionCount = added;
          normalized.stats.uniqueCount = normalized.items.length;
        }
      }

      levelCache.set(lvlUpper, normalized);
      return normalized;
    }

    async function getAllCanonical() {
      const allMap = new Map();
      for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
        const { items } = await getByLevel(lvl);
        for (const item of items) {
          if (!allMap.has(item.char)) {
            allMap.set(item.char, { ...item, jlptLevels: [lvl], primaryLevel: lvl });
          } else {
            const existing = allMap.get(item.char);
            if (!existing.jlptLevels.includes(lvl)) existing.jlptLevels.push(lvl);
          }
        }
      }
      return [...allMap.values()];
    }

    return {
      KANJIVG_PINNED_REF,
      toKanjiId,
      toKanjiVgUrl,
      isNoneLike,
      normalizeLevelList,
      getHanVietMap,
      getByLevel,
      getAllCanonical
    };
  }

  return {
    KANJIVG_PINNED_REF,
    toKanjiId,
    toKanjiVgUrl,
    isNoneLike,
    splitReadings,
    normalizeLevelList,
    createKanjiAdapter
  };
});
