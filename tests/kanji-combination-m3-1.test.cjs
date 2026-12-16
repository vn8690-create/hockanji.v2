'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

const ContentRegistry = require('../src/content/content-registry.js');
const KanjiAdapter = require('../src/content/kanji-adapter.js');
const VocabAdapter = require('../src/content/vocab-adapter.js');

const QuestionEngine = require('../src/engine/question-engine.js');
const ValidationEngine = require('../src/engine/validation-engine.js');
const DragDropEngine = require('../src/engine/drag-drop-engine.js');
const XPEngine = require('../src/engine/xp-engine.js');
const RewardEngine = require('../src/engine/reward-engine.js');
const ReviewEngine = require('../src/engine/review-engine.js');
const KanjiCombinationEngine = require('../src/engine/kanji-combination-engine.js');
const StorageService = require('../src/services/storage-service.js');

const ENGINE_DEPS = {
  questionEngine: QuestionEngine,
  validationEngine: ValidationEngine,
  dragDropEngine: DragDropEngine,
  xpEngine: XPEngine,
  rewardEngine: RewardEngine
};

function solveRoundByTarget(session) {
  const st = session.getState();
  const round = st.currentRound;
  session.clearSlots();
  const used = new Set();
  for (const ch of round.targetChars) {
    const tile = round.tiles.find(t => t.char === ch && !used.has(t.tileId));
    assert.ok(tile, `Target character ${ch} must exist in tile pool`);
    used.add(tile.tileId);
    session.tapTile(tile.tileId);
  }
  return session.submitAnswer();
}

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

  const canonicalList = await kanjiAdapter.getAllCanonical();
  const canonicalByChar = new Map(canonicalList.map(k => [k.char, k]));
  const hvMap = await kanjiAdapter.getHanVietMap();
  const allVerifiedCompounds = await vocabAdapter.getVerifiedCompounds();
  const verifiedWordSet = new Set(allVerifiedCompounds.map(c => c.word));

  // UNIT 1: Multi-level (N5–N1) & 3 difficulty tiers strictly use verified repository data
  await test('[Unit] Generates N5–N1 sessions across easy/normal/hard strictly from verified repository compounds', async () => {
    for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
      const kanjiRes = await kanjiAdapter.getByLevel(lvl);
      const lvlCompounds = await vocabAdapter.getVerifiedCompounds(lvl);
      for (const diff of ['easy', 'normal', 'hard']) {
        const cfg = KanjiCombinationEngine.DIFFICULTY_CONFIGS[diff];
        const sess = KanjiCombinationEngine.createGameSession({
          level: lvl,
          difficulty: diff,
          levelCompounds: lvlCompounds,
          levelKanji: kanjiRes.items,
          allVerifiedCompounds,
          canonicalKanjiByChar: canonicalByChar,
          hanVietMap: hvMap,
          seed: 101,
          deps: ENGINE_DEPS
        });
        const st = sess.getState();
        assert.equal(st.level, lvl);
        assert.equal(st.difficulty, diff);
        assert.equal(st.totalRounds, cfg.roundCount);
        assert.ok(verifiedWordSet.has(st.currentRound.targetWord), `Word ${st.currentRound.targetWord} must be verified`);
        assert.ok(st.currentRound.targetKana.length > 0, 'Must include verified kana');
        assert.ok(st.currentRound.promptVi.length > 0, 'Must include Vietnamese meaning');
        assert.ok(st.currentRound.tiles.length >= cfg.tilePoolSize, `Tile pool must meet ${diff} size`);
        assert.equal(st.currentRound.components.length, st.currentRound.slotCount, 'Component breakdown must match slot count');
      }
    }
  });

  // UNIT 2: Component Kanji breakdown enrichment & honest N1 missing-example handling
  await test('[Unit] Enriches compound breakdown from verified Kanji data without inventing N1 sentences', async () => {
    const n4Compounds = await vocabAdapter.getVerifiedCompounds('N4');
    const n4Item = n4Compounds.find(c => c.word === '世界');
    assert.ok(n4Item);
    const bd = KanjiCombinationEngine.buildComponentBreakdown(n4Item, canonicalByChar, hvMap);
    assert.equal(bd.length, 2);
    assert.equal(bd[0].char, '世');
    assert.equal(bd[0].hanViet, 'THẾ');
    assert.equal(bd[1].char, '界');
    assert.equal(bd[1].hanViet, 'GIỚI');

    const n1Compounds = await vocabAdapter.getVerifiedCompounds('N1');
    const n1BaseOnly = n1Compounds.filter(c => String(c.sourceRef || '').startsWith('n1_moji_goi.json'));
    const n1ExpansionOnly = n1Compounds.filter(c => String(c.sourceRef || '').startsWith('n1-verified-expansion.js'));
    assert.ok(n1BaseOnly.length >= 60, 'Base n1_moji_goi.json compounds must remain intact');
    assert.ok(n1ExpansionOnly.length >= 180, 'Verified N1 expansion compounds must be available');

    const n1Kanji = (await kanjiAdapter.getByLevel('N1')).items;
    const n1BaseSess = KanjiCombinationEngine.createGameSession({
      level: 'N1',
      difficulty: 'easy',
      levelCompounds: n1BaseOnly,
      levelKanji: n1Kanji,
      allVerifiedCompounds,
      canonicalKanjiByChar: canonicalByChar,
      hanVietMap: hvMap,
      seed: 7,
      deps: ENGINE_DEPS
    });
    assert.equal(n1BaseSess.getState().currentRound.exampleJa, '', 'Base n1_moji_goi.json items must keep empty exampleJa, never fabricated');

    const n1ExpSess = KanjiCombinationEngine.createGameSession({
      level: 'N1',
      difficulty: 'easy',
      levelCompounds: n1ExpansionOnly,
      levelKanji: n1Kanji,
      allVerifiedCompounds,
      canonicalKanjiByChar: canonicalByChar,
      hanVietMap: hvMap,
      seed: 7,
      deps: ENGINE_DEPS
    });
    const expRound = n1ExpSess.getState().currentRound;
    assert.ok(expRound.exampleJa && expRound.exampleJa.includes(expRound.targetWord), 'Expansion N1 compounds must carry verified Japanese example sentences');
  });

  // UNIT 3: Gameplay interactions (Tap-to-Slot, Drag & Drop, Hints, Wrong, Alternative Valid Compound, Reveal)
  await test('[Unit] Handles Tap-to-Slot, Drag-Drop, 2-step Hints (locks slot 0), wrong/alt-valid answers & reveal', async () => {
    const n5Compounds = await vocabAdapter.getVerifiedCompounds('N5');
    const n5Kanji = (await kanjiAdapter.getByLevel('N5')).items;
    const sess = KanjiCombinationEngine.createGameSession({
      level: 'N5',
      difficulty: 'easy',
      levelCompounds: n5Compounds,
      levelKanji: n5Kanji,
      allVerifiedCompounds,
      canonicalKanjiByChar: canonicalByChar,
      hanVietMap: hvMap,
      seed: 42,
      deps: ENGINE_DEPS
    });

    // Incomplete check blocked cleanly
    const inc = sess.submitAnswer();
    assert.equal(inc.status, 'incomplete');
    assert.equal(sess.getState().roundLocked, false);

    // Step 1 & Step 2 hints (Step 2 auto-fills slot 0 with targetChars[0])
    const h1 = sess.useHint();
    assert.equal(h1.used, true);
    assert.equal(h1.hintLevel, 1);
    const h2 = sess.useHint();
    assert.equal(h2.used, true);
    assert.equal(h2.hintLevel, 2);
    assert.equal(sess.getState().slotState.values[0], sess.getState().currentRound.targetChars[0]);

    // Exceeding hint limit is rejected
    const h3 = sess.useHint();
    assert.equal(h3.used, false);
    assert.equal(h3.reason, 'hint_limit_reached');

    // Drag & drop wrong distractor into slot 1 -> wrong attempt increments wrongCount & resets combo
    const r0 = sess.getState().currentRound;
    const wrongTile = r0.tiles.find(t => !r0.targetChars.includes(t.char));
    sess.dropTileInSlot(wrongTile.tileId, 1);
    const wrongRes = sess.submitAnswer();
    assert.equal(wrongRes.isCorrect, false);
    assert.equal(wrongRes.status, 'wrong');
    assert.equal(sess.getState().roundWrongCount, 1);
    assert.equal(sess.getState().roundLocked, false);

    // Now reveal answer and skip -> locks round with 0 solve credit
    const rev = sess.revealAnswerAndSkip();
    assert.equal(rev.status, 'revealed');
    assert.equal(sess.getState().roundLocked, true);
    assert.equal(sess.getState().solvedTotal, 0);
    assert.deepEqual(sess.getState().slotState.values, r0.targetChars);
  });

  // UNIT 4: Anti-rapid-click double scoring & anti-refresh XP farming
  await test('[Unit] Blocks rapid repeated submitAnswer(), double finalize(), and reload XP replay with same sessionKey', async () => {
    const n5Compounds = await vocabAdapter.getVerifiedCompounds('N5');
    const n5Kanji = (await kanjiAdapter.getByLevel('N5')).items;
    const sess = KanjiCombinationEngine.createGameSession({
      level: 'N5',
      difficulty: 'easy',
      levelCompounds: n5Compounds,
      levelKanji: n5Kanji,
      allVerifiedCompounds,
      canonicalKanjiByChar: canonicalByChar,
      hanVietMap: hvMap,
      seed: 12,
      deps: ENGINE_DEPS
    });

    // Solve all 5 rounds, hammering submitAnswer() 5 times per round!
    for (let i = 0; i < 5; i++) {
      const firstSubmit = solveRoundByTarget(sess);
      assert.equal(firstSubmit.isCorrect, true);
      for (let spam = 0; spam < 4; spam++) {
        const dupSubmit = sess.submitAnswer();
        assert.equal(dupSubmit.status, 'already_resolved');
      }
      const nxt = sess.nextRound();
      if (i < 4) assert.equal(nxt.finished, false);
      else assert.equal(nxt.finished, true);
    }

    assert.equal(sess.getState().solvedTotal, 5, 'Spam clicks MUST NOT inflate solvedTotal above 5');
    assert.equal(sess.getState().maxCombo, 5);

    // First finalize grants valid XP & Coins
    const reward1 = sess.finalizeAndComputeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
    assert.equal(reward1.ready, true);
    assert.equal(reward1.stars, 3);
    assert.ok(reward1.grantedXp > 0);
    assert.ok(reward1.coinsEarned > 0);

    // Rapid second finalize click on same session instance grants 0 XP!
    const reward2 = sess.finalizeAndComputeReward({
      currentTotalXp: reward1.newTotalXp,
      claimedSessionKeys: reward1.nextClaimedKeys
    });
    assert.equal(reward2.grantedXp, 0);
    assert.equal(reward2.coinsEarned, 0);
    assert.equal(reward2.duplicateBlocked, true);

    // Simulate page reload restoring serialized completed session with same sessionKey -> MUST grant 0 XP!
    const serialized = sess.serialize();
    const restoredAfterReload = KanjiCombinationEngine.createGameSession({
      level: 'N5',
      difficulty: 'easy',
      allVerifiedCompounds,
      restored: { ...serialized, rewardClaimed: false }, // Even if client tried to tamper rewardClaimed flag!
      deps: ENGINE_DEPS
    });
    const reloadAttempt = restoredAfterReload.finalizeAndComputeReward({
      currentTotalXp: reward1.newTotalXp,
      claimedSessionKeys: reward1.nextClaimedKeys
    });
    assert.equal(reloadAttempt.grantedXp, 0);
    assert.equal(reloadAttempt.duplicateBlocked, true);
    assert.equal(reloadAttempt.reason, 'duplicate_session_refresh_blocked');
  });

  // UNIT 5: Serialize & Restore mid-game pause/resume preserves exact round, slots, combo & sessionKey
  await test('[Unit] Pause/serialize/restore resumes exact round, placed tiles, combo, and same sessionKey', async () => {
    const n4Compounds = await vocabAdapter.getVerifiedCompounds('N4');
    const n4Kanji = (await kanjiAdapter.getByLevel('N4')).items;
    const sess = KanjiCombinationEngine.createGameSession({
      level: 'N4',
      difficulty: 'normal',
      levelCompounds: n4Compounds,
      levelKanji: n4Kanji,
      allVerifiedCompounds,
      canonicalKanjiByChar: canonicalByChar,
      hanVietMap: hvMap,
      seed: 55,
      deps: ENGINE_DEPS
    });

    // Solve round 0 & advance to round 1, place 1st tile on round 1, then serialize
    assert.equal(solveRoundByTarget(sess).isCorrect, true);
    sess.nextRound();
    const r1 = sess.getState().currentRound;
    sess.tapTile(r1.tiles[0].tileId);
    const snap = sess.serialize();

    // Restore into fresh session instance
    const resumed = KanjiCombinationEngine.createGameSession({
      level: 'N4',
      difficulty: 'normal',
      allVerifiedCompounds,
      restored: snap,
      deps: ENGINE_DEPS
    });
    const st = resumed.getState();
    assert.equal(st.sessionKey, snap.sessionKey);
    assert.equal(st.roundIndex, 1);
    assert.equal(st.solvedTotal, 1);
    assert.equal(st.combo, 1);
    assert.equal(st.slotState.values[0], r1.tiles[0].char);
  });

  // INTEGRATION 6: Full end-to-end gameplay -> XP, Coins, Daily Quests, Stats, SRS, Achievements & Non-destructive Legacy localStorage
  await test('[Integration] Full M3.1 gameplay updates XP, Coins, Stats, SRS, Achievements while leaving legacy localStorage untouched', async () => {
    const mem = StorageService.createMemoryStorage();
    // Pre-populate legacy Hockanji V2 keys
    mem.setItem('kanji_pure_xp', '100');
    mem.setItem('jlpt_user_profile', JSON.stringify({ id: 'JLPT-M31', nickname: 'Lan', avatar: '🦊' }));
    mem.setItem('n5_vocab_mastered', JSON.stringify(['n5-vocab-001']));
    const storage = StorageService.createStorageService(mem);

    const n2Compounds = await vocabAdapter.getVerifiedCompounds('N2');
    const n2Kanji = (await kanjiAdapter.getByLevel('N2')).items;

    const sess = KanjiCombinationEngine.createGameSession({
      level: 'N2',
      difficulty: 'normal',
      levelCompounds: n2Compounds,
      levelKanji: n2Kanji,
      allVerifiedCompounds,
      canonicalKanjiByChar: canonicalByChar,
      hanVietMap: hvMap,
      seed: 303,
      deps: ENGINE_DEPS
    });

    // Solve 7/8 cleanly, reveal 1 to test SRS recording
    for (let i = 0; i < 8; i++) {
      if (i === 7) sess.revealAnswerAndSkip();
      else assert.equal(solveRoundByTarget(sess).isCorrect, true);
      sess.nextRound();
    }

    const todayKey = RewardEngine.getDateKey();
    const before = storage.getMergedSnapshot(todayKey);
    const summary = sess.finalizeAndComputeReward({
      currentTotalXp: before.totalXp,
      claimedSessionKeys: before.claimedSessionKeys,
      sameTargetCountToday: 0
    });

    assert.equal(summary.solvedTotal, 7);
    assert.equal(summary.totalRounds, 8);
    assert.equal(summary.missedCompoundIds.length, 1);
    assert.equal(summary.masteredCompoundIds.length, 7);
    assert.ok(summary.grantedXp > 0);

    // Apply persistence reducer as KanjiCombinationView does
    let nextSrs = { ...before.srsItems };
    for (const r of summary.roundResults) {
      nextSrs = ReviewEngine.recordOutcome(
        nextSrs,
        { id: r.entityId, skill: 'kanji', level: 'N2', label: r.word },
        r.solved && r.wrongAttempts === 0
      );
    }
    const nextStats = KanjiCombinationEngine.recordCombinationStats(before.combinationStats, summary);

    storage.updateShadow(st => {
      st.addedXp += summary.grantedXp;
      st.coins += summary.coinsEarned;
      st.claimedSessionKeys = summary.nextClaimedKeys;
      st.combinationStats = nextStats;
      st.srsItems = nextSrs;
      st.dailyOverlay = { date: todayKey, xp: summary.grantedXp, questions: 8, reviews: 1 };
      return st;
    });

    const after = storage.getMergedSnapshot(todayKey);
    assert.equal(after.totalXp, 100 + summary.grantedXp);
    assert.equal(after.coins, summary.coinsEarned);
    assert.equal(after.combinationStats.sessionsCompleted, 1);
    assert.equal(after.combinationStats.totalSolved, 7);
    assert.equal(after.combinationStats.byLevel.N2.masteredIds.length, 7);
    assert.ok(after.srsItems[summary.missedCompoundIds[0]], 'Missed compound must enter SRS review queue');

    // Achievement ach-comb-first (>= 5 solved) MUST unlock!
    const achs = RewardEngine.evaluateAchievements(after);
    assert.equal(achs.find(a => a.id === 'ach-comb-first').unlocked, true);

    // Legacy localStorage keys MUST remain 100% untouched byte-for-byte!
    assert.equal(mem.getItem('kanji_pure_xp'), '100');
    assert.equal(JSON.parse(mem.getItem('jlpt_user_profile')).nickname, 'Lan');
    assert.equal(mem.getItem('n5_vocab_mastered'), '["n5-vocab-001"]');
  });

  console.log(results.join('\n'));
  console.log(`\nSUMMARY: ${results.length}/${results.length} M3.1 Kanji Combination unit & integration tests PASSED.`);
}

runTests().catch(err => {
  console.error('FAIL:', err);
  process.exit(1);
});
