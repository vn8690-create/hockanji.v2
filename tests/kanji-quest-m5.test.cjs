#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

const XPEngine = require('../src/engine/xp-engine.js');
const RewardEngine = require('../src/engine/reward-engine.js');
const ReviewEngine = require('../src/engine/review-engine.js');
const PlayerSystemEngine = require('../src/engine/player-system-engine.js');
const StorageService = require('../src/services/storage-service.js');
const SupabaseSyncService = require('../src/services/supabase-sync-service.js');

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

function makeFakeJwt(payloadObj) {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  return `${h}.${p}.fakesig`;
}

const deps = { xpEngine: XPEngine, rewardEngine: RewardEngine, reviewEngine: ReviewEngine };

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
  // 1. Idempotent Daily Quest Claiming (blocks uncompleted & double-claim)
  await runTest('1. Daily Quest claiming blocks incomplete quests & prevents refresh double-claiming', () => {
    const rNotDone = PlayerSystemEngine.evaluateDailyQuestClaim({
      dateKey: '2026-12-09', questId: 'dq-xp', dailyStats: { xp: 10, questions: 0, reviews: 0 }, claimedDailyQuests: [], deps
    });
    assert.strictEqual(rNotDone.ok, false);
    assert.strictEqual(rNotDone.reason, 'not_completed');

    const rOk = PlayerSystemEngine.evaluateDailyQuestClaim({
      dateKey: '2026-12-09', questId: 'dq-xp', dailyStats: { xp: 45, questions: 0, reviews: 0 }, claimedDailyQuests: [], deps
    });
    assert.strictEqual(rOk.ok, true);
    assert.strictEqual(rOk.coinsEarned, 15);

    // Repeat claim on same date must be blocked
    const rDup = PlayerSystemEngine.evaluateDailyQuestClaim({
      dateKey: '2026-12-09', questId: 'dq-xp', dailyStats: { xp: 45, questions: 0, reviews: 0 },
      claimedDailyQuests: rOk.nextClaimedDailyQuests, deps
    });
    assert.strictEqual(rDup.ok, false);
    assert.strictEqual(rDup.reason, 'already_claimed');
    assert.strictEqual(rDup.coinsEarned, 0);
  });

  // 2. Idempotent Achievement Claiming & Streak Freeze Shop
  await runTest('2. Achievement claiming is idempotent & Streak Freeze shop enforces coin cost and max 3 cap', () => {
    const lockedRes = PlayerSystemEngine.evaluateAchievementClaim({
      achievementId: 'ach-first-step', snapshot: { totalXp: 10 }, claimedAchievements: [], deps
    });
    assert.strictEqual(lockedRes.ok, false);
    assert.strictEqual(lockedRes.reason, 'locked');

    const okRes = PlayerSystemEngine.evaluateAchievementClaim({
      achievementId: 'ach-first-step', snapshot: { totalXp: 80 }, claimedAchievements: [], deps
    });
    assert.strictEqual(okRes.ok, true);
    assert.strictEqual(okRes.coinsEarned, 20);

    const dupRes = PlayerSystemEngine.evaluateAchievementClaim({
      achievementId: 'ach-first-step', snapshot: { totalXp: 80 }, claimedAchievements: okRes.nextClaimedAchievements, deps
    });
    assert.strictEqual(dupRes.ok, false);
    assert.strictEqual(dupRes.reason, 'already_claimed');

    // Streak Freeze purchase
    const poor = PlayerSystemEngine.evaluateStreakFreezePurchase({ currentCoins: 50, currentFreezeTokens: 0 });
    assert.strictEqual(poor.ok, false);
    assert.strictEqual(poor.reason, 'insufficient_coins');

    const bought = PlayerSystemEngine.evaluateStreakFreezePurchase({ currentCoins: 100, currentFreezeTokens: 1 });
    assert.strictEqual(bought.ok, true);
    assert.strictEqual(bought.nextCoins, 40);
    assert.strictEqual(bought.nextFreezeTokens, 2);

    const capped = PlayerSystemEngine.evaluateStreakFreezePurchase({ currentCoins: 500, currentFreezeTokens: 3 });
    assert.strictEqual(capped.ok, false);
    assert.strictEqual(capped.reason, 'max_tokens_reached');
  });

  // 3. Interactive 6-Stage SRS Review Engine & Session
  await runTest('3. SRS Review Deck + Interactive Session updates 6-stage SM-2-lite schedule & blocks double XP', () => {
    const now = Date.UTC(2026, 11, 9, 12, 0, 0);
    const snap = {
      srsItems: {
        'kanji:U+5C71': { id: 'kanji:U+5C71', skill: 'kanji', level: 'N5', label: '山 — Núi', stage: 1, nextReviewAt: now - 1000 }
      },
      legacyVocabWrongByLevel: { n5: [{ word: '図書館', reading: 'としょかん', meaning: 'thư viện' }] }
    };
    const deck = PlayerSystemEngine.buildReviewDeck({ snapshot: snap, limit: 5, nowMs: now, deps });
    assert.strictEqual(deck.length, 2);
    assert.strictEqual(deck[0].source, 'srs_due');
    assert.strictEqual(deck[1].source, 'legacy_mistake');

    const sess = PlayerSystemEngine.createSrsReviewSession({ cards: deck, nowMs: now, deps });
    // Cannot grade before flipping
    assert.strictEqual(sess.gradeCurrent(true).ok, false);

    // Card 0: flip & remember -> stage 1 -> 2
    sess.flipCard();
    const g0 = sess.gradeCurrent(true);
    assert.strictEqual(g0.ok, true);
    assert.strictEqual(g0.nextSched.stage, 2);

    // Card 1: flip & forget -> stage 0 (4h)
    sess.flipCard();
    const g1 = sess.gradeCurrent(false);
    assert.strictEqual(g1.finished, true);
    assert.strictEqual(g1.nextSched.stage, 0);

    const rew1 = sess.finalizeReward({ currentTotalXp: 0, claimedSessionKeys: [] });
    assert.ok(rew1.grantedXp > 0);
    assert.strictEqual(rew1.rememberedCount, 1);
    assert.strictEqual(rew1.forgotCount, 1);
    assert.strictEqual(sess.finalizeReward({ currentTotalXp: rew1.grantedXp, claimedSessionKeys: rew1.nextClaimedKeys }).grantedXp, 0);

    // ReviewEngine.recordReview single-item helper check
    const updatedItem = ReviewEngine.recordReview(snap.srsItems['kanji:U+5C71'], { entityId: 'kanji:U+5C71', passed: true }, now);
    assert.strictEqual(updatedItem.stage, 2);
  });

  // 4. Game History Ring Buffer (dedup by sessionKey + 40-entry cap)
  await runTest('4. Game History deduplicates by sessionKey and caps cleanly at 40 entries', () => {
    let hist = [];
    for (let i = 0; i < 45; i++) {
      hist = PlayerSystemEngine.appendGameHistory(hist, {
        sessionKey: `sess-${i}`, area: 'kanji', mode: 'kanji_battle', title: `Trận ${i}`, level: 'N5', solved: 5, total: 5, accuracyPct: 100, xpEarned: 40, coinsEarned: 20
      });
    }
    assert.strictEqual(hist.length, 40);
    assert.strictEqual(hist[0].id, 'sess-44');

    // Duplicate sessionKey replaces without duplicating
    const hist2 = PlayerSystemEngine.appendGameHistory(hist, {
      sessionKey: 'sess-44', area: 'kanji', mode: 'kanji_battle', title: 'Trận 44 updated', level: 'N5', solved: 5, total: 5, accuracyPct: 100, xpEarned: 40, coinsEarned: 20
    });
    assert.strictEqual(hist2.length, 40);
    assert.strictEqual(hist2[0].title, 'Trận 44 updated');
  });

  // 5. Security Guard: SupabaseSyncService strictly BLOCKS service_role keys & accepts anon keys
  await runTest('5. Security Guard strictly blocks Supabase service_role JWT & sb_secret_ keys on frontend', () => {
    const serviceJwt = makeFakeJwt({ role: 'service_role', iss: 'supabase' });
    const adminJwt = makeFakeJwt({ role: 'supabase_admin', iss: 'supabase' });
    const anonJwt = makeFakeJwt({ role: 'anon', iss: 'supabase' });

    assert.throws(() => SupabaseSyncService.assertNotServiceRoleKey(serviceJwt), /service_role/i);
    assert.throws(() => SupabaseSyncService.assertNotServiceRoleKey(adminJwt), /service_role/i);
    assert.throws(() => SupabaseSyncService.assertNotServiceRoleKey('sb_secret_abc123'), /service_role|secret/i);
    assert.strictEqual(SupabaseSyncService.assertNotServiceRoleKey(anonJwt), true);
  });

  // 6. Monotonic Guest <-> Cloud Sync + Portable JSON Backup (excludes auth tokens)
  await runTest('6. SupabaseSyncService executes RLS-scoped 2-way monotonic sync & strips auth tokens from JSON backup', async () => {
    const fakeLs = createMemoryLocalStorage({ kanji_pure_xp: '50' });
    const storage = StorageService.createStorageService(fakeLs);
    storage.updateShadow(st => {
      st.addedXp = 100; // Local totalXp = 150
      st.coins = 80;
      st.claimedAchievements = ['ach-first-step'];
      return st;
    });

    const anonJwt = makeFakeJwt({ role: 'anon', iss: 'supabase' });
    const calls = [];
    const mockFetch = async (url, opts) => {
      calls.push({ url, method: opts.method, headers: opts.headers, body: opts.body });
      if (url.includes('/auth/v1/token')) {
        return {
          ok: true, status: 200,
          json: async () => ({ access_token: 'user-jwt-123', refresh_token: 'ref-123', user: { id: 'uid-999', email: 'player@example.com' } })
        };
      }
      if (url.includes('/rest/v1/player_profiles') && opts.method === 'GET') {
        return {
          ok: true, status: 200,
          json: async () => ([{
            user_id: 'uid-999', total_xp: 220, coins: 40, streak_count: 5, streak_last_date: '2026-12-09',
            freeze_tokens: 2, claimed_achievements: ['ach-streak-3'], claimed_session_keys: ['cloud-sess-1']
          }])
        };
      }
      if (url.includes('/rest/v1/player_profiles') && opts.method === 'POST') {
        return { ok: true, status: 201, json: async () => ([JSON.parse(opts.body)]) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };

    const sync = SupabaseSyncService.createSupabaseSyncService({ storage, fetchImpl: mockFetch });
    assert.strictEqual(sync.getStatus().mode, 'guest_offline');

    sync.configure({ url: 'https://demo-kq.supabase.co', anonKey: anonJwt });
    await sync.signInWithPassword({ email: 'player@example.com', password: 'secret' });
    assert.strictEqual(sync.getStatus().mode, 'cloud_synced');

    const res = await sync.syncNow('2026-12-09');
    assert.strictEqual(res.synced, true);
    // Monotonic max: max(local 150, cloud 220) = 220; max(local 80, cloud 40) = 80; union achievements
    assert.strictEqual(res.merged.total_xp, 220);
    assert.strictEqual(res.merged.coins, 80);
    assert.strictEqual(res.merged.streak_count, 5);
    assert.strictEqual(res.merged.freeze_tokens, 2);
    assert.ok(res.merged.claimed_achievements.includes('ach-first-step'));
    assert.ok(res.merged.claimed_achievements.includes('ach-streak-3'));

    // Verify GET & POST used user Bearer JWT (RLS-enforced)
    assert.strictEqual(calls.find(c => c.method === 'GET').headers.Authorization, 'Bearer user-jwt-123');
    // Verify legacy kanji_pure_xp remained untouched!
    assert.strictEqual(fakeLs.getItem('kanji_pure_xp'), '50');

    // Portable JSON backup MUST strip supabaseAuth tokens
    const backup = sync.buildPortableBackup(storage.readKqShadowState());
    assert.strictEqual(backup.state.supabaseAuth, undefined, 'Portable backup must never leak auth tokens');
    const restored = sync.parsePortableBackup(JSON.stringify(backup));
    assert.strictEqual(restored.coins, 80);
  });

  // 7. SQL Migration Proposal Verification (RLS enabled on all 6 tables + auth.uid() = user_id)
  await runTest('7. Supabase M5 SQL migration proposal enables strict auth.uid() = user_id RLS on all 6 player tables', () => {
    const sql = fs.readFileSync(path.join(ROOT, 'supabase', 'm5_player_system_migration.sql'), 'utf8');
    const tables = ['player_profiles', 'learning_progress', 'completed_lessons', 'review_schedule', 'player_achievements', 'game_history'];
    for (const t of tables) {
      assert.ok(sql.includes(`create table if not exists public.${t}`), `Missing table ${t}`);
      assert.ok(sql.includes(`alter table public.${t} enable row level security`), `Missing RLS enable on ${t}`);
      assert.ok(sql.includes(`on public.${t}`), `Missing RLS policy on ${t}`);
    }
    assert.ok(sql.includes('auth.uid() = user_id'), 'SQL must enforce auth.uid() = user_id');
  });

  console.log(`\n========================================`);
  console.log(`M5 TEST SUMMARY: ${passed} passed, ${failed} failed`);
  console.log(`========================================`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
