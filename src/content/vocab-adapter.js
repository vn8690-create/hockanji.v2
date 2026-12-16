/**
 * KANJI QUEST — Vocabulary Content Adapter (Read-Only)
 * Normalizes n5/n4/n2/n1_moji_goi.json, verified N3_MOJI_BANK, and pure-Kanji compounds
 * from n5_quiz.json / n4_quiz.json for Kanji Combination & Vocabulary World.
 * - Never touches original JSON files
 * - Explicitly excludes n5_vocab_test.json (31/40 answer leak)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.VocabAdapter = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const PURE_KANJI_2_TO_4_RE = /^[\u4E00-\u9FFF]{2,4}$/;
  const ANY_KANJI_RE = /[\u4E00-\u9FFF]/g;

  // Exact verified N3 Moji-Goi bank mirrored from existing script.js N3_MOJI_BANK (49 items)
  // Kept in JS module so zero .json files are added to the Golden Data tree.
  const N3_VERIFIED_BANK = Object.freeze([
    ['情報','じょうほう','thông tin','必要な情報をインターネットで調べた。'],
    ['現在','げんざい','hiện tại','兄は現在、海外で働いている。'],
    ['丸い','まるい','tròn','丸いテーブルを窓の近くに置いた。'],
    ['有名','ゆうめい','nổi tiếng','この町は古い寺で有名だ。'],
    ['角','かど','góc','次の角を右に曲がってください。'],
    ['包む','つつむ','gói','割れないように新聞紙で包んだ。'],
    ['計算','けいさん','tính toán','旅行に必要なお金を計算した。'],
    ['記録','きろく','ghi chép','毎日の気温をノートに記録している。'],
    ['広告','こうこく','quảng cáo','駅で新しい店の広告を見た。'],
    ['冷える','ひえる','trở lạnh','夜になると急に空気が冷えた。'],
    ['検査','けんさ','kiểm tra','病院で詳しい検査を受けた。'],
    ['確か','たしか','chắc chắn','鍵をかけたかどうか確かめた。'],
    ['絵画','かいが','hội họa','美術館で日本の絵画を見た。'],
    ['資源','しげん','tài nguyên','限られた資源を大切に使う。'],
    ['悔しい','くやしい','tiếc, cay cú','一点差で負けてとても悔しかった。'],
    ['予約','よやく','đặt trước','週末のホテルを予約した。'],
    ['防ぐ','ふせぐ','phòng tránh','事故を防ぐために標識を増やした。'],
    ['乾く','かわく','khô, khát','運動したのでのどが乾いた。'],
    ['別々','べつべつ','riêng biệt','帰りは別々に家へ帰った。'],
    ['相談','そうだん','trao đổi, tư vấn','進路について先生に相談した。'],
    ['整理','せいり','sắp xếp','机の引き出しを整理した。'],
    ['交流','こうりゅう','giao lưu','地域の人との交流を深めたい。'],
    ['諦める','あきらめる','từ bỏ','雨が強くなり、登山を諦めた。'],
    ['参加','さんか','tham gia','来週の説明会に参加する。'],
    ['盛ん','さかん','thịnh hành','この町では国際交流が盛んだ。'],
    ['通過','つうか','đi qua','電車は小さな駅を通過した。'],
    ['普段','ふだん','thường ngày','普段は自転車で会社へ行く。'],
    ['短気','たんき','nóng tính','父は短気だが、すぐに謝る。'],
    ['詳しい','くわしい','chi tiết, am hiểu','詳しい説明を読んでから申し込んだ。'],
    ['急激','きゅうげき','đột ngột','気温が急激に下がった。'],
    ['積極的','せっきょくてき','tích cực','会議では積極的に意見を言う。'],
    ['適切','てきせつ','thích hợp','状況に応じて適切に判断する。'],
    ['確認','かくにん','xác nhận','出発前に時間を確認してください。'],
    ['完成','かんせい','hoàn thành','新しい橋が来月完成する。'],
    ['改善','かいぜん','cải thiện','働き方を改善する方法を考えた。'],
    ['影響','えいきょう','ảnh hưởng','睡眠不足は仕事に影響する。'],
    ['増加','ぞうか','tăng lên','外国人の利用者が増加している。'],
    ['減少','げんしょう','giảm xuống','この地域では人口が減少した。'],
    ['原因','げんいん','nguyên nhân','事故の原因を詳しく調べる。'],
    ['結果','けっか','kết quả','試験の結果は来週発表される。'],
    ['提案','ていあん','đề xuất','会議で新しい計画を提案した。'],
    ['協力','きょうりょく','hợp tác','町の人に調査への協力を頼んだ。'],
    ['責任','せきにん','trách nhiệm','自分の仕事に責任を持つ。'],
    ['判断','はんだん','phán đoán','情報を集めてから判断した。'],
    ['準備','じゅんび','chuẩn bị','発表の準備に二週間かかった。'],
    ['経験','けいけん','kinh nghiệm','海外で働いた経験がある。'],
    ['技術','ぎじゅつ','kỹ thuật','新しい技術を仕事に生かす。'],
    ['環境','かんきょう','môi trường','子どもが学びやすい環境を作る。'],
    ['制度','せいど','chế độ','会社は新しい休暇制度を始めた。']
  ]);

  function resolveCompoundHanViet(word, hanVietMap) {
    if (!hanVietMap) return '';
    const chars = [...String(word || '')];
    const kanjiOnly = chars.filter(c => /[\u4E00-\u9FFF々]/.test(c));
    if (kanjiOnly.length === 0) return '';
    let prev = '';
    const parts = [];
    for (const c of kanjiOnly) {
      if (c === '々') {
        if (!prev) return '';
        parts.push(prev);
      } else {
        const hv = hanVietMap[c];
        if (!hv) return '';
        prev = String(hv).toUpperCase();
        parts.push(prev);
      }
    }
    return parts.join(' ');
  }

  function buildSafeCloze(word, exampleJa, existingCloze) {
    if (existingCloze && String(existingCloze).trim()) {
      return String(existingCloze).trim();
    }
    const ex = String(exampleJa || '').trim();
    if (!ex || !word || !ex.includes(word)) return '';
    return ex.replace(word, '（　）');
  }

  function normalizeVocabItem(raw, level, index, sourceFile, hanVietMap) {
    const lvlUpper = String(level || 'N5').toUpperCase();
    const lvlLower = lvlUpper.toLowerCase();
    const word = String(raw.word || '').trim();
    const kana = String(raw.reading || raw.kana || '').trim();
    const meaningVi = String(raw.meaning || '').trim();
    const rawId = raw.id ? String(raw.id) : `${lvlLower}-v-${String(index + 1).padStart(3, '0')}`;
    const exampleJa = String(raw.example || '').trim();
    const exampleVi = String(raw.translation || '').trim();
    const clozeJa = buildSafeCloze(word, exampleJa, raw.cloze);
    const hvRaw = String(raw.hanViet || '').trim();
    const hanViet = hvRaw ? hvRaw.toUpperCase() : resolveCompoundHanViet(word, hanVietMap);
    const kanjiChars = word.match(ANY_KANJI_RE) || [];
    const isPureKanjiCompound = PURE_KANJI_2_TO_4_RE.test(word);

    return {
      id: `vocab:${lvlLower}:${rawId}`,
      legacyId: rawId,
      level: lvlUpper,
      topicId: String(raw.topicId || 'general'),
      topicLabel: String(raw.topic || (lvlUpper === 'N3' ? 'Từ vựng cốt lõi N3' : 'Chung')),
      word,
      kana,
      hanViet,
      meaningVi,
      pos: String(raw.pos || 'Từ vựng'),
      exampleJa,
      exampleVi,
      clozeJa,
      hasExample: Boolean(exampleJa),
      hasCloze: Boolean(clozeJa),
      synonym: String(raw.synonym || '').trim(),
      contrast: String(raw.contrast || '').trim(),
      collocation: String(raw.collocation || '').trim(),
      kanjiChars,
      isPureKanjiCompound,
      sourceRef: `${sourceFile}#${index}`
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

  function createVocabAdapter(registry, kanjiAdapter) {
    const levelCache = new Map();
    let compoundBankPromise = null;

    async function getByLevel(level) {
      const lvlUpper = String(level || 'N5').toUpperCase();
      if (levelCache.has(lvlUpper)) return levelCache.get(lvlUpper);

      const hvMap = kanjiAdapter ? await kanjiAdapter.getHanVietMap() : await registry.loadJson('han_viet_map.json').catch(() => ({}));
      let items = [];
      let baseCount = 0;
      let expansionCount = 0;

      if (lvlUpper === 'N3') {
        items = N3_VERIFIED_BANK.map((tuple, idx) =>
          normalizeVocabItem(
            {
              id: `n3-moji-${String(idx + 1).padStart(3, '0')}`,
              word: tuple[0],
              reading: tuple[1],
              meaning: tuple[2],
              example: tuple[3],
              topicId: 'n3-core',
              topic: 'Từ vựng cốt lõi N3'
            },
            'N3',
            idx,
            'script.js:N3_MOJI_BANK',
            hvMap
          )
        );
        baseCount = items.length;
      } else {
        const file = `${lvlUpper.toLowerCase()}_moji_goi.json`;
        const raw = await registry.loadJson(file);
        const arr = Array.isArray(raw) ? raw : [];
        items = arr
          .filter(x => x && x.word && x.meaning)
          .map((x, idx) => normalizeVocabItem(x, lvlUpper, idx, file, hvMap));
        baseCount = items.length;
      }

      const appendExtra = (extraList, sourceTag) => {
        if (!Array.isArray(extraList) || extraList.length === 0) return;
        const existingWords = new Set(items.map(i => i.word));
        extraList.forEach((rawExtra, idx) => {
          const w = String(rawExtra?.word || '').trim();
          if (!w || existingWords.has(w) || !rawExtra.meaning) return;
          existingWords.add(w);
          const normalizedItem = normalizeVocabItem(rawExtra, lvlUpper, idx, sourceTag, hvMap);
          normalizedItem.isExpansion = true;
          items.push(normalizedItem);
          expansionCount++;
        });
      };

      if (lvlUpper === 'N1') {
        const exp = resolveN1Expansion();
        appendExtra(exp?.N1_EXTRA_VOCAB, 'n1-verified-expansion.js');
      } else {
        const multiExp = resolveMultiExpansion();
        appendExtra(multiExp?.EXTRA_VOCAB?.[lvlUpper], 'multi-level-expansion.js');
      }

      const topicsMap = new Map();
      items.forEach(item => {
        if (!topicsMap.has(item.topicId)) {
          topicsMap.set(item.topicId, { id: item.topicId, label: item.topicLabel, count: 0 });
        }
        topicsMap.get(item.topicId).count++;
      });

      const result = {
        level: lvlUpper,
        items,
        topics: [...topicsMap.values()],
        stats: {
          baseCount,
          expansionCount,
          total: items.length,
          withExample: items.filter(i => i.hasExample).length,
          withCloze: items.filter(i => i.hasCloze).length,
          pureCompounds: items.filter(i => i.isPureKanjiCompound).length
        }
      };
      levelCache.set(lvlUpper, result);
      return result;
    }

    // Verified pure-Kanji 2-4 char compound bank across moji_goi + N3 + n5_quiz + n4_quiz (404 unique)
    async function getVerifiedCompounds(filterLevel) {
      if (!compoundBankPromise) {
        compoundBankPromise = (async () => {
          const hvMap = kanjiAdapter ? await kanjiAdapter.getHanVietMap() : await registry.loadJson('han_viet_map.json').catch(() => ({}));
          const byWord = new Map();

          const register = (entry) => {
            if (!entry || !PURE_KANJI_2_TO_4_RE.test(entry.word) || !entry.kana || !entry.meaningVi) return;
            if (!byWord.has(entry.word)) {
              byWord.set(entry.word, entry);
            } else if (!byWord.get(entry.word).exampleJa && entry.exampleJa) {
              byWord.get(entry.word).exampleJa = entry.exampleJa;
              byWord.get(entry.word).exampleVi = entry.exampleVi || '';
            }
          };

          for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
            const { items } = await getByLevel(lvl);
            for (const item of items) {
              if (item.isPureKanjiCompound) {
                register({
                  id: `compound:${lvl.toLowerCase()}:${item.word}`,
                  word: item.word,
                  chars: [...item.word],
                  kana: item.kana,
                  hanViet: item.hanViet,
                  meaningVi: item.meaningVi,
                  exampleJa: item.exampleJa,
                  exampleVi: item.exampleVi,
                  level: lvl,
                  sourceRef: item.sourceRef
                });
              }
            }
          }

          // Add verified N5 & N4 quiz compound words (have exact kana + meaning)
          for (const [lvl, file] of [['N5', 'n5_quiz.json'], ['N4', 'n4_quiz.json']]) {
            const rawQuiz = await registry.loadJson(file).catch(() => []);
            if (Array.isArray(rawQuiz)) {
              rawQuiz.forEach((q, idx) => {
                const w = String(q.kanji || '').trim();
                const k = String(q.correct || '').trim();
                const m = String(q.meaning || '').trim();
                if (!PURE_KANJI_2_TO_4_RE.test(w) || !k || !m) return;
                register({
                  id: `compound:${lvl.toLowerCase()}:${w}`,
                  word: w,
                  chars: [...w],
                  kana: k,
                  hanViet: resolveCompoundHanViet(w, hvMap),
                  meaningVi: m,
                  exampleJa: '',
                  exampleVi: '',
                  level: lvl,
                  sourceRef: `${file}#${idx}`
                });
              });
            }
          }

          return [...byWord.values()];
        })();
      }

      const all = await compoundBankPromise;
      if (!filterLevel) return all;
      const lvlUpper = String(filterLevel).toUpperCase();
      return all.filter(c => c.level === lvlUpper);
    }

    return {
      N3_VERIFIED_BANK,
      PURE_KANJI_2_TO_4_RE,
      resolveCompoundHanViet,
      buildSafeCloze,
      getByLevel,
      getVerifiedCompounds
    };
  }

  return {
    N3_VERIFIED_BANK,
    PURE_KANJI_2_TO_4_RE,
    resolveCompoundHanViet,
    buildSafeCloze,
    createVocabAdapter
  };
});
