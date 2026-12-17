/**
 * KANJI QUEST — Grammar Content Adapter (Read-Only)
 * Normalizes n5..n1_grammar.json into GrammarEntity objects.
 * - Deduplicates duplicate patterns without modifying JSON
 * - Detects & isolates the 14 corrupted Vietnamese/romaji-in-Japanese examples from games
 * - Sanitizes <s> strikethrough tag at render layer only
 * - Strips <rt> furigana cleanly for TTS & plain Japanese matching
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.GrammarAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const VN_DIACRITICS_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;
  const CORRUPT_LATIN_IN_JA_RE = /\b(hatsugen|bro|or)\b/i;

  function stripRubyToPlainJa(html) {
    return String(html || '')
      .replace(/<rt[^>]*>.*?<\/rt>/gi, '')
      .replace(/<rp[^>]*>.*?<\/rp>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function sanitizeGrammarHtml(html) {
    // Allow only safe ruby/rt/strong/em/u tags; replace erroneous <s>...</s> with <mark>
    const replaced = String(html || '').replace(/<\/?s>/gi, m => (m.startsWith('</') ? '</mark>' : '<mark class="kq-gram-hl">'));
    return replaced.replace(/<(?!\/?(?:ruby|rt|rp|mark|strong|u|br)\b)[^>]+>/gi, '');
  }

  function isCleanJapaneseExample(jaRaw) {
    const plain = stripRubyToPlainJa(jaRaw);
    if (!plain) return false;
    if (VN_DIACRITICS_RE.test(plain)) return false;
    if (CORRUPT_LATIN_IN_JA_RE.test(plain)) return false;
    // Detect stray ASCII words inside Japanese sentences (e.g. "xưởng", "sắt", "saっそk")
    if (/[a-zA-Z]{2,}/.test(plain)) return false;
    return true;
  }

  function normalizeGrammarList(rawArray, level) {
    const lvlUpper = String(level || 'N5').toUpperCase();
    const lvlLower = lvlUpper.toLowerCase();
    const sourceFile = `${lvlLower}_grammar.json`;
    const byPattern = new Map();
    let duplicateCount = 0;
    let isolatedExampleCount = 0;

    if (!Array.isArray(rawArray)) {
      return { items: [], stats: { rawCount: 0, uniqueCount: 0, duplicateCount: 0, cleanGameEligible: 0, isolatedExamples: 0 } };
    }

    rawArray.forEach((raw, idx) => {
      const pattern = String(raw?.grammar || '').trim().replace(/ののは/g, 'のは');
      if (!pattern) return;

      const examples = (Array.isArray(raw.examples) ? raw.examples : []).map((ex, exIdx) => {
        const jaRaw = String(ex?.ja || '').trim();
        const vi = String(ex?.vi || '').trim();
        const clean = isCleanJapaneseExample(jaRaw);
        if (!clean) isolatedExampleCount++;
        return {
          index: exIdx,
          jaHtml: sanitizeGrammarHtml(jaRaw),
          jaPlain: stripRubyToPlainJa(jaRaw),
          vi,
          isClean: clean,
          hasStrikeTag: /<s>/i.test(jaRaw)
        };
      });

      const qualityFlags = [];
      if (examples.some(e => !e.isClean)) qualityFlags.push('corrupted_ja_example');
      if (examples.some(e => e.hasStrikeTag)) qualityFlags.push('strike_tag_sanitized');

      if (byPattern.has(pattern)) {
        duplicateCount++;
        const existing = byPattern.get(pattern);
        examples.forEach(ex => {
          if (ex.isClean && !existing.examples.some(e => e.jaPlain === ex.jaPlain)) {
            existing.examples.push(ex);
          }
        });
        existing.sourceRefs.push(`${sourceFile}#${idx}`);
        return;
      }

      const cleanExamples = examples.filter(e => e.isClean);
      byPattern.set(pattern, {
        id: `gram:${lvlLower}:${String(byPattern.size + 1).padStart(3, '0')}`,
        level: lvlUpper,
        pattern,
        meaningVi: String(raw.meaning || '').trim(),
        explanationVi: String(raw.explanation || '').trim(),
        examples,
        cleanExamples,
        isGameEligible: cleanExamples.length > 0,
        qualityFlags,
        sourceRefs: [`${sourceFile}#${idx}`]
      });
    });

    const items = [...byPattern.values()];
    return {
      items,
      stats: {
        rawCount: rawArray.length,
        baseUniqueCount: items.length,
        expansionCount: 0,
        uniqueCount: items.length,
        duplicateCount,
        cleanGameEligible: items.filter(i => i.isGameEligible).length,
        isolatedExamples: isolatedExampleCount
      }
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

  function createGrammarAdapter(registry) {
    const levelCache = new Map();

    async function getByLevel(level) {
      const lvlUpper = String(level || 'N5').toUpperCase();
      if (levelCache.has(lvlUpper)) return levelCache.get(lvlUpper);
      const raw = await registry.loadJson(`${lvlUpper.toLowerCase()}_grammar.json`);
      const normalized = normalizeGrammarList(raw, lvlUpper);

      const multiExp = resolveMultiExpansion();
      const extraList = Array.isArray(multiExp?.EXTRA_GRAMMAR?.[lvlUpper]) ? multiExp.EXTRA_GRAMMAR[lvlUpper] : [];
      if (extraList.length > 0) {
        const existingPatterns = new Set(normalized.items.map(g => g.pattern));
        const lvlLower = lvlUpper.toLowerCase();
        let added = 0;
        extraList.forEach((rawExtra, idx) => {
          const pattern = String(rawExtra?.grammar || '').trim();
          if (!pattern || existingPatterns.has(pattern)) return;
          existingPatterns.add(pattern);
          const examples = (Array.isArray(rawExtra.examples) ? rawExtra.examples : []).map((ex, exIdx) => {
            const jaRaw = String(ex?.ja || '').trim();
            const vi = String(ex?.vi || '').trim();
            const clean = isCleanJapaneseExample(jaRaw);
            return {
              index: exIdx,
              jaHtml: sanitizeGrammarHtml(jaRaw),
              jaPlain: stripRubyToPlainJa(jaRaw),
              vi,
              isClean: clean,
              hasStrikeTag: false
            };
          });
          const cleanExamples = examples.filter(e => e.isClean);
          normalized.items.push({
            id: `gram:${lvlLower}:x${String(idx + 1).padStart(3, '0')}`,
            level: lvlUpper,
            pattern,
            meaningVi: String(rawExtra.meaning || '').trim(),
            explanationVi: String(rawExtra.explanation || '').trim(),
            examples,
            cleanExamples,
            isGameEligible: cleanExamples.length > 0,
            isExpansion: true,
            qualityFlags: [],
            sourceRefs: [`multi-level-expansion.js#${idx}`]
          });
          added++;
        });
        normalized.stats.expansionCount = added;
        normalized.stats.uniqueCount = normalized.items.length;
        normalized.stats.cleanGameEligible = normalized.items.filter(i => i.isGameEligible).length;
      }

      levelCache.set(lvlUpper, normalized);
      return normalized;
    }

    return {
      stripRubyToPlainJa,
      sanitizeGrammarHtml,
      isCleanJapaneseExample,
      normalizeGrammarList,
      getByLevel
    };
  }

  return {
    stripRubyToPlainJa,
    sanitizeGrammarHtml,
    isCleanJapaneseExample,
    normalizeGrammarList,
    createGrammarAdapter
  };
});
