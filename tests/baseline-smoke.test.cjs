'use strict';

// Milestone M1 — Baseline GitHub Pages Behavior Smoke Test (Read-Only on App Code & Data).
// Run with: node tests/baseline-smoke.test.cjs (requires local Playwright Chromium).
// Verifies current live baseline behavior at mobile (390x844) and desktop (1280x800) viewports
// AND explicitly logs known baseline observations without modifying production code.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
};

const EXPECTED_VOCAB_COUNTS = {
    n5: 30,
    n4: 60,
    n3: 49,
    n2: 120,
    n1: 83
};

function startStaticServer() {
    const requestedPaths = [];
    const server = http.createServer((req, res) => {
        const parsedUrl = new URL(req.url, 'http://127.0.0.1');
        const rel = decodeURIComponent(parsedUrl.pathname);
        requestedPaths.push(rel);
        const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
        if (file !== root && !file.startsWith(root + path.sep)) {
            res.writeHead(403).end();
            return;
        }
        const ext = path.extname(file).toLowerCase();
        const type = MIME_TYPES[ext] || 'application/octet-stream';
        fs.readFile(file, (error, data) => {
            if (error) {
                res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('Not Found');
                return;
            }
            res.writeHead(200, { 'Content-Type': type });
            res.end(data);
        });
    });

    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
            resolve({
                server,
                origin: `http://127.0.0.1:${server.address().port}`,
                requestedPaths
            });
        });
    });
}

async function assertNoHorizontalOverflow(page, label) {
    const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth
    }));
    assert(
        metrics.scrollWidth <= metrics.innerWidth,
        `${label}: horizontal overflow detected (scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth})`
    );
}

async function runViewportSmoke(browser, origin, viewport, requestedPaths) {
    const label = `${viewport.name} (${viewport.width}x${viewport.height})`;
    const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height }
    });
    const page = await context.newPage();

    const pageErrors = [];
    const failedLocalAssets = [];

    page.on('pageerror', err => pageErrors.push(err.message));
    page.on('response', res => {
        const url = res.url();
        if (url.startsWith(origin) && res.status() >= 400) {
            failedLocalAssets.push(`${res.status()} ${url}`);
        }
    });
    page.on('requestfailed', req => {
        const url = req.url();
        if (url.startsWith(origin)) {
            failedLocalAssets.push(`FAILED ${url}: ${req.failure()?.errorText || 'unknown'}`);
        }
    });

    // Block all external network calls so tests run 100% offline & deterministically.
    await page.route('**/*', route => {
        if (route.request().url().startsWith(origin)) {
            return route.continue();
        }
        return route.abort();
    });

    try {
        // 1. Home screen loads cleanly (200 OK, title, 0 overflow)
        const homeRes = await page.goto(origin, { waitUntil: 'domcontentloaded' });
        assert.equal(homeRes.status(), 200, `${label}: Home did not return 200 OK`);
        const title = await page.title();
        assert(title.includes('JLPT N5–N1'), `${label}: Unexpected title "${title}"`);
        assert(await page.locator('#man-home.active').isVisible(), `${label}: Home screen not active`);
        await assertNoHorizontalOverflow(page, `${label} Home`);

        // 2. Local Profile opens & saves nickname/avatar to localStorage
        await page.locator('.learner-chip').click();
        assert(await page.locator('#man-profile.active').isVisible(), `${label}: Profile screen did not open`);
        await page.locator('#profile-nickname').fill('M1 Tester');
        await page.locator('.avatar-picker button', { hasText: '🐼' }).click();
        await page.locator('.profile-save').click();
        assert(await page.locator('#man-home.active').isVisible(), `${label}: Profile save did not return home`);
        assert.equal(await page.locator('#home-user-name').textContent(), 'M1 Tester');
        assert.equal(await page.locator('#home-user-avatar').textContent(), '🐼');
        const savedProfile = await page.evaluate(() => JSON.parse(localStorage.getItem('jlpt_user_profile') || 'null'));
        assert.equal(savedProfile?.nickname, 'M1 Tester');
        assert.equal(savedProfile?.avatar, '🐼');

        // 3. Study Hub opens; N5 & N4 Roadmaps open; Kanji N5 loads 10 days cleanly
        await page.locator('#btn-nav-study').click();
        assert(await page.locator('#man-study-hub.active').isVisible(), `${label}: Study Hub did not open`);
        await assertNoHorizontalOverflow(page, `${label} Study Hub`);

        await page.locator('.n5-path-banner').first().click();
        assert(await page.locator('#man-n5-path.active').isVisible(), `${label}: N5 Roadmap did not open`);
        await page.locator('#man-n5-path .nut-quay-lai').click();
        assert(await page.locator('#man-study-hub.active').isVisible(), `${label}: Back from N5 Roadmap failed`);

        await page.locator('.n4-path-banner').click();
        assert(await page.locator('#man-n4-path.active').isVisible(), `${label}: N4 Roadmap did not open`);
        await page.locator('#man-n4-path .nut-quay-lai').click();

        await page.locator('.kanji-card').click();
        assert(await page.locator('#man-kanji.active').isVisible(), `${label}: Kanji level picker did not open`);
        await page.locator('#man-kanji .nut-level', { hasText: 'N5' }).click();
        assert(await page.locator('#man-hinh-chon-ngay.active').isVisible(), `${label}: Kanji N5 day screen did not open`);
        await page.waitForFunction(() => document.querySelectorAll('#vung-chua-nut-ngay button').length === 10);
        assert.equal(await page.locator('#vung-chua-nut-ngay button').count(), 10);

        // 4. Vocab N5-N1 loads all 5 levels cleanly (N5:30, N4:60, N3:49, N2:120, N1:83)
        await page.locator('#btn-nav-study').click();
        await page.locator('.vocab-card').click();
        assert(await page.locator('#man-vocab-levels.active').isVisible(), `${label}: Vocab level menu did not open`);
        const observedVocabCounts = {};
        for (const [level, expectedCount] of Object.entries(EXPECTED_VOCAB_COUNTS)) {
            await page.evaluate(lv => MoKhoTuVungJLPT(lv), level);
            await page.waitForFunction(
                ([lv, exp]) =>
                    document.getElementById('man-n2-vocab')?.classList.contains('active') &&
                    vocabStudyLevel === lv &&
                    Array.isArray(n2VocabData) &&
                    n2VocabData.length === exp,
                [level, expectedCount]
            );
            observedVocabCounts[level] = await page.evaluate(() => n2VocabData.length);
            assert.equal(observedVocabCounts[level], expectedCount, `${label}: Vocab ${level} count mismatch`);
        }

        // 5. Reading N5 opens 24 lessons, opens lesson 1, toggles translation, answers question 1
        await page.locator('#btn-nav-reading').click();
        assert(await page.locator('#man-reading-levels.active').isVisible(), `${label}: Reading levels did not open`);
        await page.locator('.reading-level-card').first().click();
        await page.waitForFunction(() => document.querySelectorAll('#reading-lesson-list .reading-lesson-card').length === 24);
        assert.equal(await page.locator('#reading-lesson-list .reading-lesson-card').count(), 24);
        await page.locator('#reading-lesson-list .reading-lesson-card').first().click();
        assert(await page.locator('#man-reading-detail.active').isVisible(), `${label}: Reading lesson 1 did not open`);

        assert(await page.locator('#reading-translation').evaluate(el => el.classList.contains('an-giau')));
        await page.locator('#translation-toggle').click();
        assert(!(await page.locator('#reading-translation').evaluate(el => el.classList.contains('an-giau'))));
        await page.locator('#translation-toggle').click();
        assert(await page.locator('#reading-translation').evaluate(el => el.classList.contains('an-giau')));

        await page.locator('#reading-q-0 button').first().click();
        assert(!(await page.locator('#reading-q-0 aside').evaluate(el => el.classList.contains('an-giau'))));

        // 6. Writing Test screen opens for N5
        await page.locator('#btn-nav-study').click();
        await page.locator('.writing-test-card').click();
        assert(await page.locator('#man-writing-test-levels.active').isVisible(), `${label}: Writing test setup did not open`);
        await page.locator('.start-writing-test').click();
        await page.waitForFunction(() => document.getElementById('man-luyen-viet')?.classList.contains('active'));
        assert(await page.locator('#writing-challenge-panel').isVisible(), `${label}: Writing challenge panel not visible`);
        assert(await page.locator('#handwriting-canvas').isVisible(), `${label}: Handwriting canvas not visible`);
        await page.locator('.writing-back').click();

        // 7. Test Arena opens N5-N1 modes and N1 Beta 01-05 picker
        await page.locator('#btn-nav-test').click();
        assert(await page.locator('#man-test-levels.active').isVisible(), `${label}: Test Arena levels did not open`);
        for (const lv of ['n5', 'n4', 'n3', 'n2', 'n1']) {
            await page.evaluate(level => ChonCapDoTest(level), lv);
            assert(await page.locator('#man-test-the-loai.active').isVisible(), `${label}: Test mode screen failed for ${lv}`);
            const heading = await page.locator('#tieu-de-level-test').textContent();
            assert(heading.toUpperCase().includes(lv.toUpperCase()), `${label}: Unexpected test heading "${heading}" for ${lv}`);
        }
        assert(await page.locator('#n1-exam-picker').isVisible(), `${label}: N1 exam picker not visible on N1 test screen`);
        const n1Options = await page.locator('#n1-exam-set option').evaluateAll(opts => opts.map(o => o.value));
        assert.deepEqual(n1Options, ['01', '02', '03', '04', '05'], `${label}: N1 Beta 01-05 picker mismatch`);

        // 8. Baseline Defect Observations (recorded as informational baseline facts, NOT hidden or fixed)
        let observations = null;
        if (viewport.recordObservations) {
            observations = {};

            // Observation A: dangHocTheoNgay Grammar state leak when switching from Kanji Day to Grammar via bottom nav
            await page.locator('#btn-nav-study').click();
            await page.locator('.kanji-card').click();
            await page.locator('#man-kanji .nut-level', { hasText: 'N5' }).click();
            await page.waitForFunction(() => document.querySelectorAll('#vung-chua-nut-ngay button').length === 10);
            await page.locator('#vung-chua-nut-ngay button').first().click();
            await page.waitForFunction(() => document.getElementById('man-hoc-chi-tiet')?.classList.contains('active') && dangHocTheoNgay === true);
            // Switch via bottom nav WITHOUT clicking ThoatHocChiTiet()
            await page.locator('#btn-nav-study').click();
            await page.locator('.grammar-card').click();
            await page.locator('#man-grammar-levels .nut-level', { hasText: 'N5' }).click();
            await page.waitForTimeout(150);
            observations.grammarStateLeak = await page.evaluate(() => ({
                dangHocTheoNgay,
                loaiHocHienTai,
                tenFileHienTai,
                loadedItemCount: Array.isArray(duLieuHienTai) ? duLieuHienTai.length : null,
                firstItemHasKanjiKey: Boolean(duLieuHienTai?.[0]?.kanji),
                firstItemHasGrammarKey: Boolean(duLieuHienTai?.[0]?.grammar || duLieuHienTai?.[0]?.cau_truc)
            }));
            // Cleanly exit detail view
            await page.evaluate(() => ThoatHocChiTiet());

            // Observation B: #race-message stale banner after mock test -> normal quiz
            await page.evaluate(() => ChonCapDoTest('n1'));
            await page.locator('#n5-mock-test-button').click();
            await page.waitForFunction(() => mangCauHoiTest.length === 68);
            const mockRaceMessage = await page.locator('#race-message').textContent();
            page.once('dialog', dialog => dialog.accept());
            await page.evaluate(() => HuyBaiTest());
            await page.evaluate(() => ChonCapDoTest('n5'));
            await page.evaluate(() => KichHoatLamDe('han-viet'));
            await page.waitForFunction(() => Array.isArray(mangCauHoiTest) && mangCauHoiTest.length === 10 && theLoaiTestChon === 'han-viet');
            const afterQuizRaceMessage = await page.locator('#race-message').textContent();
            observations.staleRaceMessage = {
                mockBanner: mockRaceMessage,
                afterNormalQuizBanner: afterQuizRaceMessage,
                persistedStaleBanner: afterQuizRaceMessage === mockRaceMessage
            };
            await page.evaluate(() => HuyBaiTest());

            // Observation C: KichHoatLamDe('tu-vung') fetches Kanji file (n5.json) instead of vocabulary bank
            const beforeReqCount = requestedPaths.length;
            await page.evaluate(() => ChonCapDoTest('n5'));
            await page.evaluate(() => KichHoatLamDe('tu-vung'));
            await page.waitForFunction(() => Array.isArray(mangCauHoiTest) && mangCauHoiTest.length > 0);
            const tuVungRequests = requestedPaths.slice(beforeReqCount).filter(p => p.endsWith('.json'));
            observations.tuVungTestFetch = {
                level: 'n5',
                fetchedJsonFiles: tuVungRequests,
                fetchedKanjiFileInsteadOfVocab: tuVungRequests.includes('/n5.json') && !tuVungRequests.includes('/n5_moji_goi.json')
            };
            await page.evaluate(() => HuyBaiTest());
        }

        assert.deepEqual(pageErrors, [], `${label}: Uncaught pageerror(s): ${pageErrors.join('; ')}`);
        assert.deepEqual(failedLocalAssets, [], `${label}: Failed local asset(s): ${failedLocalAssets.join('; ')}`);

        return {
            viewport: label,
            vocabCounts: observedVocabCounts,
            pageErrors: pageErrors.length,
            failedLocalAssets: failedLocalAssets.length,
            observations
        };
    } finally {
        await context.close();
    }
}

(async () => {
    const { server, origin, requestedPaths } = await startStaticServer();
    let browser;
    try {
        browser = await chromium.launch({ headless: true });
        const viewports = [
            { name: 'mobile', width: 390, height: 844, recordObservations: true },
            { name: 'desktop', width: 1280, height: 800, recordObservations: false }
        ];

        const summaries = [];
        for (const vp of viewports) {
            summaries.push(await runViewportSmoke(browser, origin, vp, requestedPaths));
        }

        console.log('PASS: Baseline GitHub Pages smoke test passed on mobile (390x844) and desktop (1280x800).');
        for (const s of summaries) {
            console.log(`  - ${s.viewport}: pageErrors=${s.pageErrors}, failedLocalAssets=${s.failedLocalAssets}, vocab=${JSON.stringify(s.vocabCounts)}`);
            if (s.observations) {
                console.log('  [BASELINE OBSERVATIONS — documented as-is for M1, NOT modified]:');
                console.log(`    1. dangHocTheoNgay Grammar state leak: ${JSON.stringify(s.observations.grammarStateLeak)}`);
                console.log(`    2. #race-message stale banner:         ${JSON.stringify(s.observations.staleRaceMessage)}`);
                console.log(`    3. KichHoatLamDe('tu-vung') fetch:     ${JSON.stringify(s.observations.tuVungTestFetch)}`);
            }
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }
})().catch(err => {
    console.error(err);
    process.exitCode = 1;
});
