'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

const ContentRegistry = require('../src/content/content-registry.js');
const KanjiAdapter = require('../src/content/kanji-adapter.js');
const VocabAdapter = require('../src/content/vocab-adapter.js');
const GrammarAdapter = require('../src/content/grammar-adapter.js');
const JLPTAdapter = require('../src/content/jlpt-exam-adapter.js');

const QuestionEngine = require('../src/engine/question-engine.js');
const ValidationEngine = require('../src/engine/validation-engine.js');
const DragDropEngine = require('../src/engine/drag-drop-engine.js');
const XPEngine = require('../src/engine/xp-engine.js');
const RewardEngine = require('../src/engine/reward-engine.js');
const ProgressEngine = require('../src/engine/progress-engine.js');
const ReviewEngine = require('../src/engine/review-engine.js');

const StorageService = require('../src/services/storage-service.js');
const AudioService = require('../src/services/audio-service.js');

async function runTests() {
  const results = [];
  async function test(name, fn) {
    await fn();
    results.push(`PASS: ${name}`);
  }

  const registry = ContentRegistry.createRegistry(async rel =>
    JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'))
  );
  const kanjiAdapter = KanjiAdapter.createKanjiAdapter(registry);
  const vocabAdapter = VocabAdapter.createVocabAdapter(registry, kanjiAdapter);
  const grammarAdapter = GrammarAdapter.createGrammarAdapter(registry);
  const jlptAdapter = JLPTAdapter.createJLPTAdapter(registry);

  // 1. Content Engine — KanjiAdapter (real integrated N5-N1 files + synthetic dedup/None fixture)
  await test('KanjiAdapter validates clean N1–N3 files, filters N4 None at runtime, and passes synthetic dedup/None fixture', async () => {
    const n5 = await kanjiAdapter.getByLevel('N5');
    const n4 = await kanjiAdapter.getByLevel('N4');
    const n3 = await kanjiAdapter.getByLevel('N3');
    const n2 = await kanjiAdapter.getByLevel('N2');
    const n1 = await kanjiAdapter.getByLevel('N1');

    // Verify exact unique counts across all 5 levels (base JSON + verified N1 expansion)
    assert.equal(n5.stats.uniqueCount, 99);
    assert.equal(n4.stats.uniqueCount, 186);
    assert.equal(n3.stats.uniqueCount, 367);
    assert.equal(n2.stats.uniqueCount, 210);
    assert.equal(n1.stats.baseUniqueCount, 134, 'Base n1.json must remain strictly 134 unique Kanji');
    assert.equal(n1.stats.expansionCount, 120, 'Verified N1 expansion must supply +120 non-overlapping Kanji');
    assert.equal(n1.stats.uniqueCount, 254, 'Total N1 Kanji must be 134 base + 120 expansion = 254');

    // Verify integrated N1-N3 source files contain ZERO duplicate records and ZERO literal "None"
    for (const [lvl, res] of [['N3', n3], ['N2', n2], ['N1', n1]]) {
      assert.equal(res.stats.rawCount, res.stats.baseUniqueCount, `${lvl} source file must have zero duplicates`);
      assert.equal(res.stats.duplicateCount, 0, `${lvl} duplicateCount must be 0 after PR #1`);
      assert.equal(res.stats.noneFilteredCount, 0, `${lvl} literal None count must be 0 after PR #1`);
    }

    // Verify protected N4 baseline still has 32 literal "None" kunyomi filtered cleanly at runtime without losing valid data
    assert.equal(n4.stats.duplicateCount, 0);
    assert.equal(n4.stats.noneFilteredCount, 32);
    const n4Fu = n4.items.find(k => k.char === '不');
    assert.ok(n4Fu, 'Valid N4 kanji 不 must be retained');
    assert.deepEqual(n4Fu.onyomi, ['フ', 'ブ'], 'Valid onyomi must not be dropped when kunyomi is None');
    assert.deepEqual(n4Fu.kunyomi, [], 'Literal None kunyomi must be filtered to empty array');
    assert.ok(n4Fu.examples.length >= 2, 'Valid examples must be preserved');

    for (const res of [n5, n4, n3, n2, n1]) {
      for (const item of res.items) {
        assert.match(item.id, /^kanji:U\+[0-9A-F]{4,}$/);
        assert.ok(!item.onyomi.some(r => /^none$/i.test(r)));
        assert.ok(!item.kunyomi.some(r => /^none$/i.test(r)));
        assert.ok(!item.strokeSvgUrl.includes('@master'), 'KanjiVG must be pinned, not @master');
      }
    }

    const canonical = await kanjiAdapter.getAllCanonical();
    assert.equal(canonical.length, 911);

    // Dedicated synthetic fixture: verify adapter duplicate detection/merging and None filtering without valid data loss
    const syntheticKanji = [
      { kanji: '確', meaning: 'Xác (Chính xác)', onyomi: 'カク', kunyomi: 'None', example: '確認 (Xác nhận)' },
      { kanji: '確', meaning: 'Xác (Chắc chắn)', onyomi: 'カク', kunyomi: 'たし-かめる', example: '正確 (Chính xác)' },
      { kanji: '確', meaning: 'Xác (Bản trùng thứ 3)', onyomi: 'null', kunyomi: 'たし-か', example: '確実 (Chắc chắn)' },
      { kanji: '示', meaning: 'Thị (Chỉ ra)', onyomi: 'ジ, シ', kunyomi: 'N/A', example: '表示 (Hiển thị)' }
    ];
    const fx = KanjiAdapter.normalizeLevelList(syntheticKanji, 'N2', { '確': 'XÁC', '示': 'THỊ' });
    assert.equal(fx.stats.rawCount, 4);
    assert.equal(fx.stats.uniqueCount, 2);
    assert.equal(fx.stats.duplicateCount, 2, 'Fixture must detect and merge 2 duplicate kanji rows');
    assert.equal(fx.stats.noneFilteredCount, 3, 'Fixture must filter None, null, and N/A');

    const kaku = fx.items.find(k => k.char === '確');
    assert.deepEqual(kaku.onyomi, ['カク'], 'Valid onyomi preserved while filtering null');
    assert.deepEqual(kaku.kunyomi, ['たし-かめる', 'たし-か'], 'Distinct valid kunyomi merged across duplicates');
    assert.deepEqual(kaku.examples.map(e => e.word), ['確認', '正確', '確実'], 'All distinct examples retained');
    assert.equal(kaku.sourceRefs.length, 3);

    const shi = fx.items.find(k => k.char === '示');
    assert.deepEqual(shi.onyomi, ['ジ', 'シ'], 'Multiple valid onyomi preserved');
    assert.deepEqual(shi.kunyomi, [], 'N/A kunyomi filtered cleanly');
  });

  // 2. Content Engine — VocabAdapter
  await test('VocabAdapter loads N5–N1 counts (incl. multi-level & N1 packs) and 761 verified pure-Kanji compounds', async () => {
    const counts = {};
    for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
      const res = await vocabAdapter.getByLevel(lvl);
      counts[lvl] = res.stats.total;
    }
    assert.deepEqual(counts, { N5: 83, N4: 116, N3: 129, N2: 172, N1: 303 });
    const n1 = await vocabAdapter.getByLevel('N1');
    assert.equal(n1.stats.baseCount, 83, 'Base n1_moji_goi.json must remain strictly 83 items');
    assert.equal(n1.stats.expansionCount, 220, 'Verified N1 expansion must supply +220 non-overlapping vocab items');
    assert.equal(n1.stats.withExample, 220, 'All 220 N1 expansion vocab items must have verified Japanese example sentences');
    assert.equal(n1.stats.withCloze, 220, 'All 220 N1 expansion vocab items must produce valid cloze sentences');

    const compounds = await vocabAdapter.getVerifiedCompounds();
    assert.equal(compounds.length, 761);
    assert.ok(compounds.every(c => /^[\u4E00-\u9FFF]{2,4}$/.test(c.word) && c.kana && c.meaningVi));
  });

  // 3. Content Engine — GrammarAdapter (real integrated N5-N1 files + N1 expansion + synthetic dedup fixture)
  await test('GrammarAdapter validates clean N2–N3 files, expands N1 to 75 patterns, isolates 14 corrupted examples, sanitizes <s>, and passes dedup fixture', async () => {
    const gN5 = await grammarAdapter.getByLevel('N5');
    const gN4 = await grammarAdapter.getByLevel('N4');
    const gN3 = await grammarAdapter.getByLevel('N3');
    const gN2 = await grammarAdapter.getByLevel('N2');
    const gN1 = await grammarAdapter.getByLevel('N1');

    assert.ok(!gN5.items[0].examples[0].jaHtml.includes('<s>'), '<s> tag must be sanitized at render layer');

    // Verify integrated real N1-N5 grammar files contain ZERO intra-level duplicates
    for (const [lvl, res] of [['N5', gN5], ['N4', gN4], ['N3', gN3], ['N2', gN2], ['N1', gN1]]) {
      assert.equal(res.stats.rawCount, res.stats.baseUniqueCount, `${lvl} grammar source file must have zero duplicates`);
      assert.equal(res.stats.duplicateCount, 0, `${lvl} grammar duplicateCount must be 0 after PR #1`);
    }
    assert.equal(gN3.stats.uniqueCount, 114);
    assert.equal(gN2.stats.uniqueCount, 123);
    assert.equal(gN1.stats.baseUniqueCount, 15, 'Base n1_grammar.json must remain strictly 15 items');
    assert.equal(gN1.stats.expansionCount, 60, 'Verified N1 grammar expansion must supply +60 patterns');
    assert.equal(gN1.stats.uniqueCount, 75, 'Total N1 grammar patterns must be 75');
    assert.equal(gN3.stats.isolatedExamples + gN2.stats.isolatedExamples + gN1.stats.isolatedExamples, 14);

    // Dedicated synthetic fixture: verify adapter duplicate pattern merging preserves clean examples & isolates corrupted ones
    const syntheticGrammar = [
      {
        grammar: '～かねない',
        meaning: 'Có nguy cơ xảy ra điều xấu',
        explanation: 'Diễn tả khả năng dẫn đến kết quả không mong muốn.',
        examples: [{ ja: '秘密を漏らすと, rắc rối かねない 。', vi: 'Nếu tiết lộ bí mật có thể gây rắc rối.' }]
      },
      {
        grammar: '～かねない',
        meaning: 'Có thể dẫn đến điều không hay',
        explanation: 'Cảnh báo rủi ro.',
        examples: [{ ja: '<ruby>無理<rt>むり</rt></ruby>をすると<ruby>病気<rt>びょうき</rt></ruby>になりかねない。', vi: 'Nếu cố quá sức có thể bị ốm.' }]
      }
    ];
    const gFx = GrammarAdapter.normalizeGrammarList(syntheticGrammar, 'N2');
    assert.equal(gFx.stats.rawCount, 2);
    assert.equal(gFx.stats.uniqueCount, 1);
    assert.equal(gFx.stats.duplicateCount, 1, 'Fixture must detect and merge duplicate grammar pattern');
    assert.equal(gFx.stats.isolatedExamples, 1, 'Corrupted VN-in-JA example must remain isolated');
    assert.equal(gFx.items[0].examples.length, 2, 'Clean example from duplicate entry must be merged in');
    assert.equal(gFx.items[0].examples.filter(e => e.isClean).length, 1);
  });

  // 4. Content Engine — JLPTAdapter & Reading
  await test('JLPTAdapter preserves authentic N5–N1 exam quotas and strips <rt> for TTS', async () => {
    const eN5 = await jlptAdapter.loadExam('N5');
    const eN4 = await jlptAdapter.loadExam('N4');
    const eN3 = await jlptAdapter.loadExam('N3', '01');
    const eN2 = await jlptAdapter.loadExam('N2', 's01');
    const eN1 = await jlptAdapter.loadExam('N1', '01');

    assert.equal(eN5.questions.length, 43);
    assert.equal(eN5.minutes, 60);
    assert.equal(eN4.questions.length, 57);
    assert.equal(eN4.minutes, 80);
    assert.equal(eN3.questions.length, 74);
    assert.equal(eN3.minutes, 100);
    assert.equal(eN2.questions.length, 71);
    assert.equal(eN2.minutes, 105);
    assert.equal(eN1.questions.length, 68);
    assert.equal(eN1.minutes, 110);

    const rN5 = await jlptAdapter.getReadingByLevel('N5');
    assert.equal(rN5.length, 24);
    const cleaned = AudioService.stripHtmlAndRuby('<ruby>学校<rt>がっこう</rt></ruby>へ<ruby>行<rt>い</rt></ruby>く');
    assert.equal(cleaned, '学校へ行く');
  });

  // 5. Game Engine — QuestionEngine & ValidationEngine
  await test('QuestionEngine + ValidationEngine handle Kanji Combination (exact, alt valid word, wrong) and Kanji Reading', async () => {
    const n5Kanji = (await kanjiAdapter.getByLevel('N5')).items;
    const n5Compounds = await vocabAdapter.getVerifiedCompounds('N5');
    const allCompounds = await vocabAdapter.getVerifiedCompounds();

    const combQs = QuestionEngine.generateCombinationQuestions(n5Compounds, n5Kanji, { count: 5, seed: 42 });
    assert.equal(combQs.length, 5);
    const q0 = combQs[0];
    const okRes = ValidationEngine.validateCombination(q0, [...q0.targetWord], allCompounds);
    assert.equal(okRes.isCorrect, true);
    assert.equal(okRes.status, 'correct');

    const incRes = ValidationEngine.validateCombination(q0, [[...q0.targetWord][0]], allCompounds);
    assert.equal(incRes.isCorrect, false);
    assert.equal(incRes.status, 'incomplete');

    const otherCompound = allCompounds.find(c => c.word !== q0.targetWord && c.word.length === q0.slotCount);
    const altRes = ValidationEngine.validateCombination(q0, [...otherCompound.word], allCompounds);
    assert.equal(altRes.isCorrect, false);
    assert.equal(altRes.status, 'valid_other_word');

    const readQs = QuestionEngine.generateKanjiReadingQuestions(n5Kanji, { count: 8, seed: 99 });
    assert.equal(readQs.length, 8);
    for (const rq of readQs) {
      assert.equal(rq.options.length, 4);
      assert.equal(new Set(rq.options).size, 4);
      assert.equal(ValidationEngine.validateMcq(rq, rq.answerIndex).isCorrect, true);
    }
  });

  // 6. Game Engine — DragDropEngine (Tap-to-Slot, Drag & Drop, Keyboard)
  await test('DragDropEngine supports Tap-to-Slot, Drag & Drop slot moves, and Keyboard Backspace', async () => {
    const sess = DragDropEngine.createSlotSession({
      slotCount: 2,
      tiles: [
        { tileId: 't1', char: '病' },
        { tileId: 't2', char: '院' },
        { tileId: 't3', char: '山' }
      ]
    });

    sess.tapTile('t1');
    sess.tapTile('t2');
    assert.deepEqual(sess.getState().values, ['病', '院']);
    assert.equal(sess.getState().isComplete, true);

    // Keyboard Backspace removes last filled slot
    sess.handleKeydown({ key: 'Backspace', preventDefault() {} });
    assert.deepEqual(sess.getState().values, ['病', '']);

    // Direct Drag & Drop into slot 1
    sess.placeTileInSlot('t3', 1);
    assert.deepEqual(sess.getState().values, ['病', '山']);

    // Tap slot 1 clears it
    sess.tapSlot(1);
    assert.deepEqual(sess.getState().values, ['病', '']);

    sess.clearAll();
    assert.deepEqual(sess.getState().values, ['', '']);
  });

  // 7. Game Engine — XPEngine (Anti-Refresh Guard + Level Curve)
  await test('XPEngine computes level progression and blocks duplicate session refresh farming', async () => {
    const lv1 = XPEngine.computeLevelState(0);
    assert.equal(lv1.level, 1);
    assert.equal(lv1.nextLevelXp, 100);

    const lv2 = XPEngine.computeLevelState(100);
    assert.equal(lv2.level, 2);

    const first = XPEngine.evaluateAward({
      currentTotalXp: 0,
      actionType: 'kanji_combination',
      accuracy: 1,
      comboMax: 4,
      sessionKey: 'sess-unique-1',
      completedValidly: true,
      claimedSessionKeys: []
    });
    assert.ok(first.grantedXp > 0);

    // Refresh replay with exact same sessionKey MUST grant 0 XP
    const refreshAttempt = XPEngine.evaluateAward({
      currentTotalXp: first.newTotalXp,
      actionType: 'kanji_combination',
      accuracy: 1,
      comboMax: 4,
      sessionKey: 'sess-unique-1',
      completedValidly: true,
      claimedSessionKeys: first.nextClaimedKeys
    });
    assert.equal(refreshAttempt.grantedXp, 0);
    assert.equal(refreshAttempt.reason, 'duplicate_session_refresh_blocked');

    // Invalid action grants 0 XP
    const invalid = XPEngine.evaluateAward({
      currentTotalXp: 0,
      actionType: 'kanji_combination',
      accuracy: 1,
      sessionKey: 'sess-invalid',
      completedValidly: false
    });
    assert.equal(invalid.grantedXp, 0);
  });

  // 8. Game Engine — RewardEngine, ProgressEngine & ReviewEngine
  await test('RewardEngine starts daily quests at 0/3 (no fake 33%), Streak Freeze & SRS 6-stage work', async () => {
    const emptyDaily = RewardEngine.buildDailyQuests({ xp: 0, questions: 0, reviews: 0 });
    assert.equal(emptyDaily.completedCount, 0);
    assert.equal(emptyDaily.percent, 0);

    // Streak Freeze saves a 1-day gap
    const now = new Date('2026-12-09T10:00:00Z');
    const savedStreak = RewardEngine.evaluateStreak({ count: 5, lastDate: '2026-12-07', freezeTokens: 1 }, now);
    assert.equal(savedStreak.count, 6);
    assert.equal(savedStreak.freezeTokens, 0);
    assert.equal(savedStreak.usedFreeze, true);

    // SRS scheduling
    let srs = ReviewEngine.recordOutcome({}, { id: 'kanji:U+5C71', skill: 'kanji', level: 'N5', label: '山' }, false, 1000);
    assert.equal(srs['kanji:U+5C71'].stage, 0);
    srs = ReviewEngine.recordOutcome(srs, { id: 'kanji:U+5C71' }, true, 2000);
    assert.equal(srs['kanji:U+5C71'].stage, 1);

    // Continue learning prioritizes paused JLPT mock
    const cont = ProgressEngine.resolveContinueLearning({
      pausedExams: { n1: { examCode: 'N1-BETA-01', index: 5, remaining: 4200, questions: new Array(68).fill({}) } }
    });
    assert.equal(cont.type, 'resume_jlpt_mock');
    assert.equal(cont.level, 'N1');
  });

  // 9. StorageService — Non-destructive read of legacy localStorage keys
  await test('StorageService reads legacy 21-key data and NEVER mutates or deletes legacy keys', async () => {
    const mem = StorageService.createMemoryStorage();
    mem.setItem('kanji_pure_xp', '250');
    mem.setItem('jlpt_user_profile', JSON.stringify({ id: 'JLPT-ABC123', nickname: 'Minh', avatar: '🐼' }));
    mem.setItem('jlpt_learning_streak', JSON.stringify({ count: 4, lastDate: '2026-12-09' }));
    mem.setItem('n5_vocab_mastered', JSON.stringify(['n5-vocab-001', 'n5-vocab-002']));
    mem.setItem('n5_vocab_wrong', JSON.stringify(['n5-vocab-003']));
    mem.setItem('writing_done_山', '1');
    mem.setItem('reading_completed', JSON.stringify({ 'n5-r01': true }));

    const storage = StorageService.createStorageService(mem);
    const mergedBefore = storage.getMergedSnapshot('2026-12-09');
    assert.equal(mergedBefore.totalXp, 250);
    assert.equal(mergedBefore.profile.nickname, 'Minh');
    assert.equal(mergedBefore.streak, 4);
    assert.equal(mergedBefore.vocabMasteredCount, 2);
    assert.equal(mergedBefore.writtenKanjiCount, 1);
    assert.equal(mergedBefore.readingCompletedCount, 1);

    // Update Kanji Quest shadow state
    storage.updateShadow(st => {
      st.addedXp = 30;
      st.coins = 15;
      st.profileOverride = { nickname: 'Minh RPG', avatar: '🐉' };
      return st;
    });
    storage.setTheme('twilight');

    // Legacy keys MUST remain 100% untouched byte-for-byte!
    assert.equal(mem.getItem('kanji_pure_xp'), '250');
    assert.equal(JSON.parse(mem.getItem('jlpt_user_profile')).nickname, 'Minh');
    assert.equal(mem.getItem('writing_done_山'), '1');

    // Merged snapshot reflects legacy + new XP safely
    const mergedAfter = storage.getMergedSnapshot('2026-12-09');
    assert.equal(mergedAfter.totalXp, 280);
    assert.equal(mergedAfter.coins, 15);
    assert.equal(mergedAfter.profile.nickname, 'Minh RPG');

    // Dry-run migration preview does NOT execute destructive migration
    const preview = storage.previewMigration();
    assert.equal(preview.destructiveExecuted, false);
    assert.equal(preview.legacyKeyCount, 7);
    assert.equal(preview.summary.vocabWrongTotal, 1);
  });

  // 10. AudioService chunking
  await test('AudioService chunks long Japanese reading passages under Chrome 15s cutoff', async () => {
    const longText = 'これはテストの文章です。'.repeat(25);
    const chunks = AudioService.chunkJapaneseText(longText, 110);
    assert.ok(chunks.length >= 3);
    assert.ok(chunks.every(c => c.length <= 110));
  });

  console.log(results.join('\n'));
  console.log(`\nSUMMARY: ${results.length}/${results.length} Kanji Quest M2 tests PASSED.`);
}

runTests().catch(err => {
  console.error('FAIL:', err);
  process.exit(1);
});
