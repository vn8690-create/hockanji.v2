#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

// Load Content Engine
const ContentRegistry = require('../src/content/content-registry.js');
const KanjiAdapter = require('../src/content/kanji-adapter.js');
const VerifiedRadicals = require('../src/content/verified-radicals.js');

// Load Game Engine
const QuestionEngine = require('../src/engine/question-engine.js');
const ValidationEngine = require('../src/engine/validation-engine.js');
const DragDropEngine = require('../src/engine/drag-drop-engine.js');
const XPEngine = require('../src/engine/xp-engine.js');
const RewardEngine = require('../src/engine/reward-engine.js');
const KanjiWritingEngine = require('../src/engine/kanji-writing-engine.js');
const KanjiGamesEngine = require('../src/engine/kanji-games-engine.js');
const StorageService = require('../src/services/storage-service.js');

function createNodeFetcher() {
  return async function nodeFetchJson(relPath) {
    const full = path.join(ROOT, relPath);
    return JSON.parse(fs.readFileSync(full, 'utf8'));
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
    clear() { store.clear(); },
    _dump() { return Object.fromEntries(store.entries()); }
  };
}

const sharedDeps = {
  questionEngine: QuestionEngine,
  validationEngine: ValidationEngine,
  dragDropEngine: DragDropEngine,
  xpEngine: XPEngine,
  rewardEngine: RewardEngine,
  verifiedRadicals: VerifiedRadicals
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
  const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
  const kanjiByLevel = {};
  for (const lvl of LEVELS) {
    kanjiByLevel[lvl] = (await kanjiAdapter.getByLevel(lvl)).items;
  }

  // -------------------------------------------------------------------------
  // 1. VERIFIED KANJIVG RADICALS INTEGRITY
  // -------------------------------------------------------------------------
  await runTest('1. VerifiedRadicals contains 280 KanjiVG@r20240807 + Kangxi-214 entries across N5–N1 with zero unverified invention', () => {
    const allChars = Object.keys(VerifiedRadicals.ENTRIES || {});
    assert.strictEqual(allChars.length, 280, `Expected 280 verified radical entries, got ${allChars.length}`);
    assert.strictEqual(VerifiedRadicals.TOTAL_VERIFIED, 280);
    assert.strictEqual(VerifiedRadicals.SOURCE_REF, 'KanjiVG@r20240807 + Kangxi-214');

    // Spot check unknown / invented char returns null
    assert.strictEqual(VerifiedRadicals.getForKanji('𠀀'), null);
    assert.strictEqual(VerifiedRadicals.getForKanji(''), null);

    // Check every level has solid verified coverage
    const minCounts = { N5: 20, N4: 60, N3: 100, N2: 60, N1: 40 };
    for (const lvl of LEVELS) {
      const covered = kanjiByLevel[lvl].filter(k => Boolean(VerifiedRadicals.getForKanji(k.char)));
      assert.ok(covered.length >= minCounts[lvl], `${lvl} verified radical coverage ${covered.length} < ${minCounts[lvl]}`);
      for (const k of covered) {
        const rad = VerifiedRadicals.getForKanji(k.char);
        assert.strictEqual(rad.source, VerifiedRadicals.SOURCE_REF);
        assert.ok(Array.isArray(rad.parts) && rad.parts.length === 2, `${k.char} must have 2 verified parts`);
        for (const p of rad.parts) {
          assert.ok(p.glyph && p.meaningVi, `Missing glyph/meaningVi on ${k.char}`);
        }
      }
    }
  });

  // -------------------------------------------------------------------------
  // 2. M3.2 RADICAL PUZZLE ENGINE
  // -------------------------------------------------------------------------
  await runTest('2. M3.2 Radical Puzzle: verified-only pool, swapped-position hint, hint/reveal, & anti-XP-farming', () => {
    for (const lvl of LEVELS) {
      const s = KanjiGamesEngine.createRadicalSession({
        level: lvl, kanjiItems: kanjiByLevel[lvl], count: 4, seed: `rad-${lvl}`, deps: sharedDeps
      });
      const st = s.getState();
      assert.strictEqual(st.totalRounds, 4);
      assert.strictEqual(st.currentRound.source, VerifiedRadicals.SOURCE_REF);
      assert.ok(VerifiedRadicals.getForKanji(st.currentRound.targetChar), `Unverified kanji leaked in ${lvl}`);
    }

    // Gameplay flow on N5
    const session = KanjiGamesEngine.createRadicalSession({
      level: 'N5', kanjiItems: kanjiByLevel.N5, count: 3, seed: 'rad-flow-1', deps: sharedDeps
    });

    // Round 0: incomplete -> swapped order -> exact order
    const r0 = session.getState().currentRound;
    assert.strictEqual(session.submitAnswer().status, 'incomplete');

    const t0 = r0.tiles.find(t => t.char === r0.targetParts[0].glyph);
    const t1 = r0.tiles.find(t => t.char === r0.targetParts[1].glyph && t.tileId !== t0?.tileId);
    assert.ok(t0 && t1, 'Target part tiles must be present in pool');

    // Place swapped if parts differ
    if (r0.targetParts[0].glyph !== r0.targetParts[1].glyph) {
      session.dropTile(t1.tileId, 0);
      session.dropTile(t0.tileId, 1);
      const swapRes = session.submitAnswer();
      assert.strictEqual(swapRes.isCorrect, false);
      assert.strictEqual(swapRes.status, 'wrong');
      assert.ok(swapRes.explanation.includes('ngược vị trí'), 'Expected swapped-position feedback');
      session.clearSlots();
    }

    // Place exact order
    session.dropTile(t0.tileId, 0);
    session.dropTile(t1.tileId, 1);
    const okRes = session.submitAnswer();
    assert.strictEqual(okRes.isCorrect, true);
    assert.strictEqual(session.getState().solved, 1);
    assert.strictEqual(session.submitAnswer().status, 'locked', 'Locked round must reject re-submit');

    // Round 1: useHint fills slot 0, then complete
    session.nextRound();
    const r1 = session.getState().currentRound;
    session.useHint();
    assert.strictEqual(session.getState().hintUsed, true);
    assert.strictEqual(session.getState().slotState.values[0], r1.targetParts[0].glyph);
    const usedSlot0TileId = session.getState().slotState.slots[0]?.tile?.tileId;
    const r1t1 = r1.tiles.find(t => t.char === r1.targetParts[1].glyph && t.tileId !== usedSlot0TileId);
    const r1t1Fallback = r1t1 || r1.tiles.find(t => t.char === r1.targetParts[1].glyph);
    session.dropTile(r1t1Fallback.tileId, 1);
    assert.strictEqual(session.submitAnswer().isCorrect, true);

    // Round 2: revealAndSkip locks without incrementing solved
    session.nextRound();
    session.revealAndSkip();
    assert.strictEqual(session.getState().feedback.status, 'revealed');
    assert.strictEqual(session.getState().solved, 2);

    const endRes = session.nextRound();
    assert.strictEqual(endRes.finished, true);

    // Finalize reward + anti-double-claim
    const rew1 = session.finalizeReward({ currentTotalXp: 100, claimedSessionKeys: [] });
    assert.ok(rew1.grantedXp > 0, 'Expected positive XP on first valid finalize');
    assert.ok(rew1.coinsEarned > 0, 'Expected positive coins');
    const rew2 = session.finalizeReward({ currentTotalXp: 100 + rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys });
    assert.strictEqual(rew2.grantedXp, 0);
    assert.strictEqual(rew2.duplicateBlocked, true);
  });

  // -------------------------------------------------------------------------
  // 3. M3.3 KANJI READING ENGINE
  // -------------------------------------------------------------------------
  await runTest('3. M3.3 Kanji Reading: mixed/onyomi/kunyomi modes, ZERO "None" leaks (incl. N4), & anti-refresh XP', () => {
    for (const lvl of LEVELS) {
      for (const mode of ['mixed', 'onyomi', 'kunyomi']) {
        const s = KanjiGamesEngine.createReadingSession({
          level: lvl, mode, kanjiItems: kanjiByLevel[lvl], count: 6, seed: `read-${lvl}-${mode}`, deps: sharedDeps
        });
        let st = s.getState();
        assert.ok(st.total >= 5, `Reading session ${lvl}/${mode} should have >=5 questions`);
        while (st.status === 'active') {
          const q = st.current;
          assert.strictEqual(q.options.length, 4, `Expected 4 options for ${q.kanji}`);
          assert.strictEqual(new Set(q.options).size, 4, `Duplicate options in ${lvl}/${mode} ${q.kanji}`);
          for (const opt of q.options) {
            assert.notStrictEqual(String(opt).trim().toLowerCase(), 'none', `"None" leaked into ${lvl}/${mode}`);
          }
          if (mode === 'onyomi') assert.strictEqual(q.readingKind, 'onyomi');
          if (mode === 'kunyomi') assert.strictEqual(q.readingKind, 'kunyomi');

          const res = s.selectOption(q.answerIndex);
          assert.strictEqual(res.isCorrect, true);
          assert.strictEqual(s.selectOption((q.answerIndex + 1) % 4).status, 'locked', 'Cannot re-answer locked reading question');
          s.next();
          st = s.getState();
        }
        const rew1 = s.finalizeReward({ currentTotalXp: 50, claimedSessionKeys: [] });
        assert.ok(rew1.grantedXp > 0);
        const rew2 = s.finalizeReward({ currentTotalXp: 50, claimedSessionKeys: rew1.nextClaimedKeys });
        assert.strictEqual(rew2.grantedXp, 0);
        assert.strictEqual(rew2.duplicateBlocked, true);
      }
    }
  });

  // -------------------------------------------------------------------------
  // 4. M3.4 KANJI MEMORY ENGINE
  // -------------------------------------------------------------------------
  await runTest('4. M3.4 Kanji Memory: hanviet (skips kokuji 枠)/meaning/reading, unique labels, mismatch & stars', () => {
    for (const subMode of ['hanviet', 'meaning', 'reading']) {
      const s = KanjiGamesEngine.createMemorySession({
        level: 'N1', subMode, kanjiItems: kanjiByLevel.N1, pairCount: 6, seed: `mem-${subMode}`, deps: sharedDeps
      });
      const st = s.getState();
      assert.strictEqual(st.pairCount, 6);
      assert.strictEqual(st.cards.length, 12);

      // All match-side labels must be unique (no ambiguity)
      const matchCards = st.cards.filter(c => c.side === 'match');
      assert.strictEqual(new Set(matchCards.map(c => c.text)).size, 6, `Ambiguous match labels in ${subMode}`);
      if (subMode === 'hanviet') {
        assert.ok(!st.cards.some(c => c.kanji.char === '枠'), 'Kokuji 枠 must be skipped in hanviet mode');
      }
    }

    // Play through a full 4-pair board with 1 intentional mismatch
    const mem = KanjiGamesEngine.createMemorySession({
      level: 'N5', subMode: 'hanviet', kanjiItems: kanjiByLevel.N5, pairCount: 4, seed: 'mem-play', deps: sharedDeps
    });
    const cards = mem.getState().cards;
    const byPair = new Map();
    for (const c of cards) {
      if (!byPair.has(c.pairId)) byPair.set(c.pairId, []);
      byPair.get(c.pairId).push(c);
    }
    const pairList = Array.from(byPair.values());

    // Intentional mismatch between pair 0 card 0 and pair 1 card 1
    assert.strictEqual(mem.flipCard(pairList[0][0].cardId).action, 'opened');
    const mis = mem.flipCard(pairList[1][1].cardId);
    assert.strictEqual(mis.action, 'mismatch');
    assert.strictEqual(mem.getState().misses, 1);
    mem.clearMismatch();

    // Match all 4 pairs cleanly
    for (let i = 0; i < pairList.length; i++) {
      mem.flipCard(pairList[i][0].cardId);
      const res = mem.flipCard(pairList[i][1].cardId);
      assert.strictEqual(res.action, 'matched');
    }

    const doneState = mem.getState();
    assert.strictEqual(doneState.status, 'finished');
    assert.strictEqual(doneState.matchedCount, 4);

    const rew1 = mem.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
    assert.strictEqual(rew1.stars, 3, '1 miss should earn 3 stars');
    assert.ok(rew1.grantedXp > 0);
    const rew2 = mem.finalizeReward({ currentTotalXp: rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys });
    assert.strictEqual(rew2.grantedXp, 0);
    assert.strictEqual(rew2.duplicateBlocked, true);
  });

  // -------------------------------------------------------------------------
  // 5. M3.5 KANJI WRITING ENGINE
  // -------------------------------------------------------------------------
  await runTest('5. M3.5 Kanji Writing Engine: pinned KanjiVG URL, SVG sanitizer, 1-pt dot resampling, & stroke scoring', () => {
    assert.strictEqual(KanjiWritingEngine.KANJIVG_REF, 'r20240807');
    assert.strictEqual(
      KanjiWritingEngine.getKanjiVgUrl('山'),
      'https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@r20240807/kanji/05c71.svg'
    );

    const dirtySvg = '<svg onload="alert(1)"><script>evil()</script><style>.x{}</style><foreignObject>bad</foreignObject><path d="M0 0 L10 10"/></svg>';
    const cleanSvg = KanjiWritingEngine.sanitizeSvgMarkup(dirtySvg);
    assert.ok(!cleanSvg.includes('<script>'));
    assert.ok(!cleanSvg.includes('<foreignObject>'));
    assert.ok(!cleanSvg.includes('<style>'));
    assert.ok(!cleanSvg.includes('onload='));
    assert.ok(cleanSvg.includes('<path d="M0 0 L10 10"/>'));

    // 1-point dot stroke must NOT be dropped
    const dot = KanjiWritingEngine.resamplePolyline([{ x: 50, y: 50 }], 24);
    assert.strictEqual(dot.length, 24);
    assert.strictEqual(dot[0].x, 50);

    // Reference strokes for 十 (horizontal + vertical)
    const refCross = [
      [{ x: 10, y: 50 }, { x: 90, y: 50 }],
      [{ x: 50, y: 10 }, { x: 50, y: 90 }]
    ];

    // Exact match -> ~100 & pass
    const exactRes = KanjiWritingEngine.scoreHandwriting(refCross, refCross);
    assert.strictEqual(exactRes.passed, true);
    assert.ok(exactRes.score >= 95, `Expected exact score >= 95, got ${exactRes.score}`);
    assert.strictEqual(exactRes.perStrokeFeedback.length, 2);
    assert.strictEqual(exactRes.perStrokeFeedback[0].status, 'good');

    // Wrong stroke order (vertical first, horizontal second) -> fail
    const wrongOrder = [refCross[1], refCross[0]];
    const wrongRes = KanjiWritingEngine.scoreHandwriting(wrongOrder, refCross);
    assert.strictEqual(wrongRes.passed, false, `Swapped stroke order must fail, got score=${wrongRes.score}`);

    // Empty user strokes -> 0 / fail
    assert.strictEqual(KanjiWritingEngine.scoreHandwriting([], refCross).passed, false);

    // Offline fallback when KanjiVG reference unavailable
    const offlineRes = KanjiWritingEngine.scoreHandwriting(refCross, []);
    assert.strictEqual(offlineRes.offlineFallback, true);
    assert.strictEqual(offlineRes.passed, false);
  });

  // -------------------------------------------------------------------------
  // 6. M3.6 KANJI BATTLE RPG ENGINE
  // -------------------------------------------------------------------------
  await runTest('6. M3.6 Kanji Battle RPG: 5 Region Bosses, Crit dmg, Shield 50/50, Heal, Victory & Defeat', () => {
    for (const lvl of LEVELS) {
      assert.ok(KanjiGamesEngine.REGION_BOSSES[lvl], `Missing Region Boss for ${lvl}`);
    }
    assert.ok(KanjiGamesEngine.REGION_BOSSES.N1.maxHp > KanjiGamesEngine.REGION_BOSSES.N5.maxHp);

    // Victory run with Shield 50/50, Crit combo, and Heal
    const battle = KanjiGamesEngine.createBattleSession({
      level: 'N5', kanjiItems: kanjiByLevel.N5, seed: 'battle-win', deps: sharedDeps
    });

    // Shield eliminates exactly 2 wrong indices
    const q0 = battle.getState().currentQuestion;
    assert.strictEqual(battle.useShield5050(), true);
    assert.strictEqual(battle.useShield5050(), false, 'Shield can only be used once');
    const elim = battle.getState().eliminatedIndices;
    assert.strictEqual(elim.length, 2);
    assert.ok(!elim.includes(q0.answerIndex), 'Shield must never eliminate correct option');

    // Take 1 hit so playerHearts drops 4 -> 3 (needed to test Heal)
    const wrongOpt = [0, 1, 2, 3].find(i => i !== q0.answerIndex);
    const missTurn = battle.answerTurn(wrongOpt);
    assert.strictEqual(missTurn.type, 'miss');
    assert.strictEqual(battle.getState().playerHearts, 3);
    assert.strictEqual(battle.useHeal(), false, 'Heal requires combo >= 3');

    // Hit 1 (20 dmg), Hit 2 (20 dmg), Hit 3 (Crit 35 dmg -> total 75 dmg, bossHp 25)
    for (let i = 0; i < 3; i++) {
      const q = battle.getState().currentQuestion;
      const turn = battle.answerTurn(q.answerIndex);
      if (i < 2) {
        assert.strictEqual(turn.type, 'hit');
        assert.strictEqual(turn.damage, 20);
      } else {
        assert.strictEqual(turn.type, 'crit');
        assert.strictEqual(turn.damage, 35);
      }
    }
    assert.strictEqual(battle.getState().bossHp, 25);
    assert.strictEqual(battle.getState().healAvailable, true);
    assert.strictEqual(battle.useHeal(), true);
    assert.strictEqual(battle.getState().playerHearts, 4);
    assert.strictEqual(battle.useHeal(), false, 'Heal can only be used once');

    // Finishing Crit (35 dmg -> bossHp 0 -> victory)
    const finTurn = battle.answerTurn(battle.getState().currentQuestion.answerIndex);
    assert.strictEqual(finTurn.type, 'crit');
    assert.strictEqual(battle.getState().status, 'victory');

    const winRew1 = battle.finalizeReward({ currentTotalXp: 200, claimedSessionKeys: [] });
    assert.strictEqual(winRew1.won, true);
    assert.ok(winRew1.grantedXp > 0);
    assert.ok(winRew1.coinsEarned >= 15);
    const winRew2 = battle.finalizeReward({ currentTotalXp: 200, claimedSessionKeys: winRew1.nextClaimedKeys });
    assert.strictEqual(winRew2.grantedXp, 0);
    assert.strictEqual(winRew2.duplicateBlocked, true);

    // Defeat run (4 consecutive misses)
    const defeatBattle = KanjiGamesEngine.createBattleSession({
      level: 'N4', kanjiItems: kanjiByLevel.N4, seed: 'battle-lose', deps: sharedDeps
    });
    for (let i = 0; i < 4; i++) {
      const q = defeatBattle.getState().currentQuestion;
      defeatBattle.answerTurn((q.answerIndex + 1) % 4);
    }
    assert.strictEqual(defeatBattle.getState().status, 'defeat');
    assert.strictEqual(defeatBattle.getState().playerHearts, 0);
    const loseRew = defeatBattle.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
    assert.strictEqual(loseRew.won, false);
    assert.strictEqual(loseRew.status, 'defeat');
  });

  // -------------------------------------------------------------------------
  // 7. STORAGE & LEGACY LOCALSTORAGE NON-DESTRUCTIVE INTEGRATION
  // -------------------------------------------------------------------------
  await runTest('7. StorageService preserves all 21 legacy keys & tracks M3 stats/achievements cleanly', () => {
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
    const legacySeed = {};
    for (const key of LEGACY_21_KEYS) {
      legacySeed[key] = JSON.stringify({ sentinel: key });
    }
    const fakeLs = createMemoryLocalStorage(legacySeed);
    const storage = StorageService.createStorageService(fakeLs);

    // Simulate M3 stats updates (radical session completed, boss defeated, kanji written)
    storage.updateShadow(st => {
      st.kanjiGamesStats = {
        radicalSessions: 1,
        readingSessions: 2,
        memorySessions: 1,
        bossesDefeated: 1
      };
      st.extraWrittenKanji = ['山', '川', '清'];
      return st;
    });

    const snap = storage.getMergedSnapshot('2026-12-09');
    assert.strictEqual(snap.kanjiGamesStats.radicalSessions, 1);
    assert.strictEqual(snap.kanjiGamesStats.bossesDefeated, 1);

    // Check M3 achievements unlock properly via RewardEngine on the real merged snapshot
    const achs = RewardEngine.evaluateAchievements(snap);
    const radAch = achs.find(a => a.id === 'ach-radical-master');
    const bossAch = achs.find(a => a.id === 'ach-boss-slayer');
    assert.ok(radAch && radAch.unlocked, 'ach-radical-master must unlock when radicalSessions >= 1');
    assert.ok(bossAch && bossAch.unlocked, 'ach-boss-slayer must unlock when bossesDefeated >= 1');

    // Verify all 21 legacy keys are 100% untouched
    for (const key of LEGACY_21_KEYS) {
      assert.strictEqual(fakeLs.getItem(key), JSON.stringify({ sentinel: key }), `Legacy key mutated: ${key}`);
    }
  });

  console.log(`\n========================================`);
  console.log(`M3 FULL TEST SUMMARY: ${passed} passed, ${failed} failed`);
  console.log(`========================================`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
