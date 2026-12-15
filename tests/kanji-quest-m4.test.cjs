#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');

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
const VocabGamesEngine = require('../src/engine/vocab-games-engine.js');
const GrammarGamesEngine = require('../src/engine/grammar-games-engine.js');
const StorageService = require('../src/services/storage-service.js');
const AudioService = require('../src/services/audio-service.js');

function createNodeFetcher() {
  return async function nodeFetchJson(relPath) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
  };
}

function createMemoryLocalStorage(seed = {}) {
  const store = new Map(Object.entries(seed));
  return {
    get length() { return store.size; },
    key(i) { return Array.from(store.keys())[i] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); }
  };
}

const deps = {
  questionEngine: QuestionEngine,
  validationEngine: ValidationEngine,
  dragDropEngine: DragDropEngine,
  xpEngine: XPEngine,
  rewardEngine: RewardEngine
};

let passed = 0;
let failed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`❌ FAIL: ${name}\n   ${err.stack || err.message}`);
  }
}

async function main() {
  const registry = ContentRegistry.createRegistry(createNodeFetcher());
  const kanjiAdapter = KanjiAdapter.createKanjiAdapter(registry);
  const vocabAdapter = VocabAdapter.createVocabAdapter(registry, kanjiAdapter);
  const grammarAdapter = GrammarAdapter.createGrammarAdapter(registry);
  const jlptAdapter = JLPTAdapter.createJLPTAdapter(registry);

  const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
  const vocabByLevel = {};
  const grammarByLevel = {};
  for (const lvl of LEVELS) {
    vocabByLevel[lvl] = (await vocabAdapter.getByLevel(lvl)).items;
    grammarByLevel[lvl] = (await grammarAdapter.getByLevel(lvl)).items;
  }

  // 1. Vocab Game 1: Match Word (N5-N1, unique meanings, mismatch + match + anti-XP-farm)
  await runTest('1. Vocab Match Word works across N5–N1 with unique meanings, mismatch tracking & anti-XP-farm', () => {
    for (const lvl of LEVELS) {
      const s = VocabGamesEngine.createMatchWordSession({ level: lvl, vocabItems: vocabByLevel[lvl], pairCount: 6, seed: `mw-${lvl}`, deps });
      const st = s.getState();
      assert.strictEqual(st.totalPairs, 6);
      assert.strictEqual(new Set(st.rightCards.map(c => c.meaning.toLowerCase())).size, 6, `Duplicate meanings in Match Word ${lvl}`);
    }

    const s = VocabGamesEngine.createMatchWordSession({ level: 'N5', vocabItems: vocabByLevel.N5, pairCount: 4, seed: 'mw-flow', deps });
    const init = s.getState();
    // Intentional mismatch
    const wrongRight = init.rightCards.find(r => r.pairId !== init.leftCards[0].pairId);
    s.selectLeft(init.leftCards[0].cardId);
    const mis = s.selectRight(wrongRight.cardId);
    assert.strictEqual(mis.action, 'mismatch');
    assert.strictEqual(s.getState().mistakes, 1);

    // Match all 4 pairs
    for (const left of init.leftCards) {
      const right = init.rightCards.find(r => r.pairId === left.pairId);
      s.selectLeft(left.cardId);
      const res = s.selectRight(right.cardId);
      assert.strictEqual(res.action, 'matched');
    }
    assert.strictEqual(s.getState().status, 'finished');
    const rew1 = s.finalizeReward({ currentTotalXp: 100, claimedSessionKeys: [] });
    assert.ok(rew1.grantedXp > 0);
    const rew2 = s.finalizeReward({ currentTotalXp: 100 + rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys });
    assert.strictEqual(rew2.grantedXp, 0);
    assert.strictEqual(rew2.duplicateBlocked, true);
  });

  // 2. Vocab Game 2: Listen & Choose (N5-N1, audio fields, kana hint, per-round lock, anti-XP-farm)
  await runTest('2. Vocab Listen & Choose works across N5–N1 with audio text, Kana hint & per-round lock', () => {
    for (const lvl of LEVELS) {
      const s = VocabGamesEngine.createListenChooseSession({ level: lvl, vocabItems: vocabByLevel[lvl], count: 5, seed: `vl-${lvl}`, deps });
      let st = s.getState();
      assert.strictEqual(st.total, 5);
      while (st.status === 'active') {
        assert.ok(st.current.speakText && st.current.speakKana, `Missing audio fields in ${lvl}`);
        assert.strictEqual(st.current.options.length, 4);
        assert.strictEqual(new Set(st.current.options).size, 4);
        s.revealHint();
        assert.strictEqual(s.getState().hintRevealed, true);
        const res = s.selectOption(st.current.answerIndex);
        assert.strictEqual(res.isCorrect, true);
        assert.strictEqual(s.selectOption((st.current.answerIndex + 1) % 4).status, 'locked');
        s.next();
        st = s.getState();
      }
      const rew1 = s.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
      assert.ok(rew1.grantedXp > 0);
      assert.strictEqual(s.finalizeReward({ currentTotalXp: rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys }).grantedXp, 0);
    }
  });

  // 3. Vocab Game 3 & 5: Fill in the Blank & Sentence Completion (verified N5-N1 cloze + honest zero-example fallback)
  await runTest('3. Vocab Fill-in-the-Blank & Sentence Completion use real N5–N1 examples and keep honest zero-example fallback', () => {
    for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
      const fill = VocabGamesEngine.createFillBlankSession({ level: lvl, vocabItems: vocabByLevel[lvl], count: 4, seed: `vf-${lvl}`, deps });
      assert.strictEqual(fill.getState().meta.usesVerifiedCloze, true, `Expected verified cloze in ${lvl}`);
      assert.ok(fill.getState().current.sentenceJa.includes('（'), `Expected real cloze blank in ${lvl}`);

      const comp = VocabGamesEngine.createSentenceCompletionSession({ level: lvl, vocabItems: vocabByLevel[lvl], count: 4, seed: `vc-${lvl}`, deps });
      assert.strictEqual(comp.getState().meta.usesVerifiedExamples, true, `Expected verified examples in ${lvl}`);
      assert.ok(comp.getState().current.sentenceJa.includes('＿＿＿'), `Expected sentence completion slot in ${lvl}`);
    }

    // Items with no raw examples (e.g., base n1_moji_goi.json subset) must still transparently report no_raw_examples
    const zeroExampleSubset = vocabByLevel.N1.filter(i => !i.hasExample);
    assert.ok(zeroExampleSubset.length >= 4, 'Base N1 items without examples must remain intact');
    const fbFill = VocabGamesEngine.createFillBlankSession({ level: 'N1', vocabItems: zeroExampleSubset, count: 4, seed: 'vf-N1-fb', deps });
    assert.strictEqual(fbFill.getState().meta.usesVerifiedCloze, false);
    assert.strictEqual(fbFill.getState().meta.fallbackReason, 'no_raw_examples');

    const fbComp = VocabGamesEngine.createSentenceCompletionSession({ level: 'N1', vocabItems: zeroExampleSubset, count: 4, seed: 'vc-N1-fb', deps });
    assert.strictEqual(fbComp.getState().meta.usesVerifiedExamples, false);
    assert.strictEqual(fbComp.getState().meta.fallbackReason, 'no_raw_examples');
  });

  // 4. Vocab Game 4: Word Memory (12 cards, unique meanings, match + mismatch + stars + anti-XP-farm)
  await runTest('4. Vocab Word Memory guarantees unique meanings, handles mismatch/match & blocks double XP', () => {
    const mem = VocabGamesEngine.createWordMemorySession({ level: 'N4', vocabItems: vocabByLevel.N4, pairCount: 6, seed: 'wmem-1', deps });
    const cards = mem.getState().cards;
    assert.strictEqual(cards.length, 12);
    const meaningCards = cards.filter(c => c.side === 'meaning');
    assert.strictEqual(new Set(meaningCards.map(c => c.text.toLowerCase())).size, 6);

    const byPair = new Map();
    cards.forEach(c => {
      if (!byPair.has(c.pairId)) byPair.set(c.pairId, []);
      byPair.get(c.pairId).push(c);
    });
    for (const pair of byPair.values()) {
      mem.flipCard(pair[0].cardId);
      const res = mem.flipCard(pair[1].cardId);
      assert.strictEqual(res.action, 'matched');
    }
    assert.strictEqual(mem.getState().status, 'finished');
    const rew = mem.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
    assert.strictEqual(rew.stars, 3);
    assert.ok(rew.grantedXp > 0);
    assert.strictEqual(mem.finalizeReward({ currentTotalXp: rew.grantedXp, claimedSessionKeys: rew.nextClaimedKeys }).grantedXp, 0);
  });

  // 5. Grammar Game 1: Sentence Builder (lossless chunking, Tap/Drag/Hint/Reveal, mandatory grammar explanation)
  await runTest('5. Grammar Sentence Builder works across N5–N1 with lossless chunking, hint, reveal & mandatory explanation', () => {
    for (const lvl of LEVELS) {
      const sb = GrammarGamesEngine.createSentenceBuilderSession({ level: lvl, grammarItems: grammarByLevel[lvl], count: 4, seed: `sb-${lvl}`, deps });
      let st = sb.getState();
      assert.strictEqual(st.totalRounds, 4);

      // Verify chunks reassemble exactly to clean Japanese sentence
      assert.strictEqual(st.currentRound.targetChunks.join(''), st.currentRound.targetSentence);

      // Round 0: incomplete -> hint -> complete exactly
      assert.strictEqual(sb.submitAnswer().status, 'incomplete');
      sb.useHint();
      assert.strictEqual(sb.getState().slotState.values[0], st.currentRound.targetChunks[0]);

      sb.clearSlots();
      const used = new Set();
      st.currentRound.targetChunks.forEach((ch, idx) => {
        const tile = st.currentRound.tiles.find(t => t.char === ch && !used.has(t.tileId));
        used.add(tile.tileId);
        sb.dropTile(tile.tileId, idx);
      });
      const ok = sb.submitAnswer();
      assert.strictEqual(ok.isCorrect, true);
      assert.ok(ok.grammarInfo && ok.grammarInfo.pattern && ok.grammarInfo.explanationVi, `Missing grammar explanation in ${lvl}`);
      assert.strictEqual(sb.submitAnswer().status, 'locked');

      // Reveal remaining rounds to finish cleanly
      sb.nextRound();
      while (sb.getState().status === 'active') {
        sb.revealAndSkip();
        sb.nextRound();
      }
      const rew1 = sb.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
      assert.ok(rew1.grantedXp > 0);
      assert.strictEqual(sb.finalizeReward({ currentTotalXp: rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys }).grantedXp, 0);
    }
  });

  // 6. Grammar Games 2, 3, 4, 5: Particle, Quiz, Find the Mistake, Conversation (all N5-N1, zero corrupted examples, mandatory explanations)
  await runTest('6. Grammar Particle, Quiz, Find-the-Mistake & Conversation work across N5–N1 with zero corrupted examples & full explanations', () => {
    // Regression guard: copula です / でした must NEVER be mistaken for particle で
    const copulaTest = GrammarGamesEngine.extractCleanParticleMatch('ハノイは東京ほど寒くないです。');
    assert.ok(copulaTest && copulaTest.particle !== 'で', `Copula です must not match particle で, got ${JSON.stringify(copulaTest)}`);
    assert.ok(!copulaTest.maskedJa.includes('［ ？ ］す'), 'Copula です must remain intact');

    const VN_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
    for (const lvl of LEVELS) {
      const runners = [
        GrammarGamesEngine.createParticleChallengeSession({ level: lvl, grammarItems: grammarByLevel[lvl], count: 4, seed: `gp-${lvl}`, deps }),
        GrammarGamesEngine.createGrammarQuizSession({ level: lvl, grammarItems: grammarByLevel[lvl], count: 4, seed: `gq-${lvl}`, deps }),
        GrammarGamesEngine.createFindMistakeSession({ level: lvl, grammarItems: grammarByLevel[lvl], count: 4, seed: `gm-${lvl}`, deps }),
        GrammarGamesEngine.createConversationChallengeSession({ level: lvl, grammarItems: grammarByLevel[lvl], count: 4, seed: `gc-${lvl}`, deps })
      ];

      for (const r of runners) {
        let st = r.getState();
        assert.ok(st.total >= 3, `${st.mode} ${lvl} should have >=3 questions`);
        while (st.status === 'active') {
          const q = st.current;
          assert.ok(q.options.length >= 3 && q.options.length <= 4);
          assert.ok(q.grammarInfo.pattern && q.grammarInfo.meaningVi && q.grammarInfo.explanationVi, `Missing explanation on ${st.mode}/${lvl}`);
          // Ensure isolated corrupted Vietnamese-in-Japanese examples never leak into Japanese sentence fields
          if (q.grammarInfo.exampleJaPlain) {
            assert.ok(!VN_RE.test(q.grammarInfo.exampleJaPlain), `Corrupted VN leaked into JA in ${st.mode}/${lvl}: ${q.grammarInfo.exampleJaPlain}`);
          }
          const res = r.selectOption(q.answerIndex);
          assert.strictEqual(res.isCorrect, true);
          assert.ok(res.grammarInfo && res.reasonVi, `Missing post-turn explanation in ${st.mode}/${lvl}`);
          assert.strictEqual(r.selectOption((q.answerIndex + 1) % q.options.length).status, 'locked');
          r.next();
          st = r.getState();
        }
        const rew1 = r.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
        assert.ok(rew1.grantedXp > 0);
        assert.strictEqual(r.finalizeReward({ currentTotalXp: rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys }).grantedXp, 0);
      }
    }
  });

  // 7. Reading & Listening Integration + M4 Achievements + 21 Legacy localStorage Keys Protection
  await runTest('7. Reading/Listening TTS chunking, M4 achievements & 21 legacy localStorage keys preservation', async () => {
    // Verify Reading passages load across all 5 levels and strip <rt> for Listening TTS
    for (const lvl of LEVELS) {
      const passages = await jlptAdapter.getReadingByLevel(lvl);
      assert.ok(passages.length >= 1, `Missing reading passages for ${lvl}`);
      for (const p of passages.slice(0, 3)) {
        assert.ok(p.passagePlainForTts && !p.passagePlainForTts.includes('<rt>'), `Furigana <rt> leaked into TTS in ${lvl}`);
        const chunks = AudioService.chunkJapaneseText(p.passagePlainForTts);
        assert.ok(chunks.length >= 1 && chunks.every(c => c.length <= 160));
      }
    }

    // Verify 21 legacy localStorage keys remain 100% untouched while M4 stats & achievements update
    const LEGACY_21_KEYS = [
      'kanji_pure_xp', 'kanji_pure_streak', 'kanji_pure_written_n5', 'kanji_pure_srs_v1',
      'kanji_pure_daily_v1', 'kanji_pure_profile_v1', 'kanji_pure_exam_history_v1',
      'kanji_pure_learned_n5', 'kanji_pure_learned_n4', 'kanji_pure_learned_n3',
      'kanji_pure_learned_n2', 'kanji_pure_learned_n1',
      'kanji_pure_vocab_n5', 'kanji_pure_vocab_n4', 'kanji_pure_vocab_n3',
      'kanji_pure_vocab_n2', 'kanji_pure_vocab_n1',
      'kanji_pure_grammar_n5', 'kanji_pure_grammar_n4', 'kanji_pure_grammar_n3',
      'kanji_pure_theme'
    ];
    const seed = {};
    LEGACY_21_KEYS.forEach(k => { seed[k] = JSON.stringify({ sentinel: k }); });
    const fakeLs = createMemoryLocalStorage(seed);
    const storage = StorageService.createStorageService(fakeLs);

    storage.updateShadow(st => {
      st.vocabGamesStats = { sessionsCompleted: 2, byMode: { match: 1, listen: 1, fill: 0, memory: 0, complete: 0 } };
      st.grammarGamesStats = { sessionsCompleted: 2, byMode: { builder: 1, particle: 1, quiz: 0, mistake: 0, conversation: 0 } };
      st.extraReadingCompleted = ['n5-0'];
      return st;
    });

    const snap = storage.getMergedSnapshot('2026-12-09');
    assert.strictEqual(snap.vocabGamesStats.sessionsCompleted, 2);
    assert.strictEqual(snap.grammarGamesStats.sessionsCompleted, 2);
    assert.ok(snap.readingCompletedByLevel.n5.includes('n5-0'));

    const achs = RewardEngine.evaluateAchievements(snap);
    assert.ok(achs.find(a => a.id === 'ach-vocab-explorer')?.unlocked, 'ach-vocab-explorer should unlock');
    assert.ok(achs.find(a => a.id === 'ach-grammar-knight')?.unlocked, 'ach-grammar-knight should unlock');

    for (const k of LEGACY_21_KEYS) {
      assert.strictEqual(fakeLs.getItem(k), JSON.stringify({ sentinel: k }), `Legacy key mutated: ${k}`);
    }
  });

  console.log(`\n========================================`);
  console.log(`M4 TEST SUMMARY: ${passed} passed, ${failed} failed`);
  console.log(`========================================`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
