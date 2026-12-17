#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { performance } = require('perf_hooks');

const ROOT = path.resolve(__dirname, '..');

const ContentRegistry = require('../src/content/content-registry.js');
const KanjiAdapter = require('../src/content/kanji-adapter.js');
const VocabAdapter = require('../src/content/vocab-adapter.js');
const GrammarAdapter = require('../src/content/grammar-adapter.js');
const JLPTAdapter = require('../src/content/jlpt-exam-adapter.js');
const KanjiWritingEngine = require('../src/engine/kanji-writing-engine.js');
const SupabaseSyncService = require('../src/services/supabase-sync-service.js');

function createNodeFetcher() {
  return async function nodeFetchJson(relPath) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
  };
}

function walkFiles(dir, extFilter) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'tmp'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full, extFilter));
    else if (!extFilter || extFilter(full, ent.name)) out.push(full);
  }
  return out;
}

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

  // -------------------------------------------------------------------------
  // GATE 1: AUTHENTIC JLPT N5-N1 EXAM PRESERVATION
  // -------------------------------------------------------------------------
  await runTest('1. JLPT N5–N1 Preservation: all 12 official sets load with exact quotas, timers, 4 options & intact grouped passages', async () => {
    const expected = {
      N5: { count: 43, minutes: 60 },
      N4: { count: 57, minutes: 80 },
      N3: { count: 74, minutes: 100 },
      N2: { count: 71, minutes: 105 },
      N1: { count: 68, minutes: 110 }
    };

    let totalSetsChecked = 0;
    for (const [lvl, exp] of Object.entries(expected)) {
      const bp = jlptAdapter.JLPT_BLUEPRINTS[lvl];
      assert.ok(bp && bp.sets.length >= 1, `Missing blueprint for ${lvl}`);
      for (const set of bp.sets) {
        const exam = await jlptAdapter.loadExam(lvl, set.id);
        totalSetsChecked++;
        assert.strictEqual(exam.minutes, exp.minutes, `${lvl}/${set.id} minutes mismatch`);
        assert.strictEqual(exam.questions.length, exp.count, `${lvl}/${set.id} question count mismatch: got ${exam.questions.length}`);

        // Verify contiguous grouped reading passages (no split passageId!)
        const seenPassages = new Set();
        let prevPid = null;
        for (const q of exam.questions) {
          assert.ok(Array.isArray(q.options) && q.options.length === 4, `${lvl}/${set.id} Q${q.number} must have 4 options`);
          assert.ok(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < 4, `${lvl}/${set.id} Q${q.number} invalid answerIndex`);
          if (q.passageId) {
            if (q.passageId !== prevPid) {
              assert.ok(!seenPassages.has(q.passageId), `${lvl}/${set.id} passageId ${q.passageId} was split apart!`);
              seenPassages.add(q.passageId);
            }
            prevPid = q.passageId;
          } else {
            prevPid = null;
          }
        }
      }
    }
    assert.ok(totalSetsChecked >= 12, `Expected >=12 JLPT sets checked, got ${totalSetsChecked}`);
  });

  // -------------------------------------------------------------------------
  // GATE 2: SECURITY REVIEW (STATIC CODE SCAN + RUNTIME SANITIZERS)
  // -------------------------------------------------------------------------
  await runTest('2. Security Review: zero hardcoded secrets/eval/inline handlers in src/ + XSS & service_role guards verified', () => {
    const srcFiles = [
      ...walkFiles(path.join(ROOT, 'src'), (_, n) => n.endsWith('.js')),
      path.join(ROOT, 'index.html'),
      path.join(ROOT, 'sw.js')
    ];

    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8');
      const rel = path.relative(ROOT, file);
      assert.ok(!/\beval\s*\(/.test(text), `Forbidden eval() in ${rel}`);
      assert.ok(!/\bnew\s+Function\s*\(/.test(text), `Forbidden new Function() in ${rel}`);
      assert.ok(!/\son(?:click|error|load|mouseover)\s*=\s*["']/.test(text), `Forbidden inline event handler in ${rel}`);
      assert.ok(!/eyJhbGciOi[A-Za-z0-9_-]{20,}/.test(text), `Hardcoded JWT found in ${rel}`);
      assert.ok(!/sb_secret_[A-Za-z0-9_-]{8,}/.test(text), `Hardcoded Supabase secret found in ${rel}`);
    }

    // Runtime XSS sanitizer checks
    const badSvg = '<svg onclick="x()"><script>alert(1)</script><foreignObject><iframe/></foreignObject><path d="M0 0"/></svg>';
    const cleanSvg = KanjiWritingEngine.sanitizeSvgMarkup(badSvg);
    assert.ok(!cleanSvg.includes('<script') && !cleanSvg.includes('onclick') && !cleanSvg.includes('foreignObject'));

    const badGram = '<s>強調</s><img src=x onerror="alert(1)"><script>bad()</script><ruby>漢<rt>かん</rt></ruby>';
    const cleanGram = GrammarAdapter.sanitizeGrammarHtml(badGram);
    assert.ok(!cleanGram.includes('<img') && !cleanGram.includes('<script') && cleanGram.includes('<ruby>') && cleanGram.includes('<mark'));

    // Runtime service_role guard
    assert.throws(() => SupabaseSyncService.assertNotServiceRoleKey('sb_secret_live_12345'), /CHẶN BẢO MẬT/);
  });

  // -------------------------------------------------------------------------
  // GATE 3: PERFORMANCE & MOBILE BUNDLE BUDGET
  // -------------------------------------------------------------------------
  await runTest('3. Performance Budget: core app < 180 KB gzipped, total incl. expansion packs < 320 KB gzipped & full N5–N1 cold load < 800 ms', async () => {
    const zlib = require('zlib');
    const appAssets = [
      ...walkFiles(path.join(ROOT, 'src'), (_, n) => n.endsWith('.js')),
      ...walkFiles(path.join(ROOT, 'css'), (_, n) => n.endsWith('.css')),
      path.join(ROOT, 'index.html'),
      path.join(ROOT, 'sw.js')
    ];
    let totalBytes = 0;
    let totalGzipBytes = 0;
    let coreGzipBytes = 0;
    for (const f of appAssets) {
      const buf = fs.readFileSync(f);
      const gz = zlib.gzipSync(buf).length;
      totalBytes += buf.length;
      totalGzipBytes += gz;
      if (!/-expansion\.js$/.test(f)) {
        coreGzipBytes += gz;
      }
    }
    const totalKb = Math.round(totalBytes / 1024);
    const gzipKb = Math.round(totalGzipBytes / 1024);
    const coreGzipKb = Math.round(coreGzipBytes / 1024);
    console.log(`   ℹ Core App Code: ${coreGzipKb} KB gzipped | Total incl. Expansion Packs: ${totalKb} KB raw / ${gzipKb} KB gzipped (${appAssets.length} files)`);
    assert.ok(coreGzipKb < 180, `Core app code too heavy: ${coreGzipKb} KB >= 180 KB`);
    assert.ok(totalKb < 1100, `Raw bundle too heavy: ${totalKb} KB >= 1100 KB`);
    assert.ok(gzipKb < 320, `Gzipped mobile transfer too heavy: ${gzipKb} KB >= 320 KB`);

    const t0 = performance.now();
    for (const lvl of ['N5', 'N4', 'N3', 'N2', 'N1']) {
      await Promise.all([
        kanjiAdapter.getByLevel(lvl),
        vocabAdapter.getByLevel(lvl),
        grammarAdapter.getByLevel(lvl),
        jlptAdapter.getReadingByLevel(lvl)
      ]);
    }
    const elapsedMs = Math.round(performance.now() - t0);
    console.log(`   ℹ Cold load + normalize ALL N5–N1 (Kanji + Vocab + Grammar + Reading): ${elapsedMs} ms`);
    assert.ok(elapsedMs < 800, `Cold content normalization took ${elapsedMs} ms (>= 800 ms)`);
  });

  // -------------------------------------------------------------------------
  // GATE 4: ANDROID PWA & ZERO ADDED .JSON FILES CHECK
  // -------------------------------------------------------------------------
  await runTest('4. Android PWA manifest.webmanifest, SVG icon & sw.js valid with ZERO added .json files', () => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
    assert.strictEqual(manifest.display, 'standalone');
    assert.strictEqual(manifest.start_url, './index.html');
    assert.ok(manifest.icons && manifest.icons.length >= 1);
    assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'icon-kanji-quest.svg')));
    assert.ok(fs.existsSync(path.join(ROOT, 'sw.js')));

    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.ok(html.includes('href="./manifest.webmanifest"'));
    assert.ok(html.includes('43 câu/10 Mondai/60 phút'), 'Legacy JLPT meta assertion preserved');

    // Confirm strictly 49 data .json files in repo (0 new .json added!)
    const dataJsons = walkFiles(ROOT, (_, name) => name.endsWith('.json') && !['package.json', 'package-lock.json'].includes(name));
    assert.strictEqual(dataJsons.length, 49, `Expected strictly 49 data JSON files, found ${dataJsons.length}`);
  });

  console.log(`\n========================================`);
  console.log(`M6 RELEASE GATE SUMMARY: ${passed} passed, ${failed} failed`);
  console.log(`========================================`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
