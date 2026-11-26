'use strict';

// Milestone M2.1 — Regression tests for the 4 critical bugfixes in script.js.
// Pure Node.js built-ins ONLY (zero external dependencies); uses vm.runInContext harness.
// Run with: node tests/m2-1-bugfixes.test.cjs

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const DEFAULT_RACE_MESSAGE = 'Bình tĩnh, đọc kỹ và giữ nhịp làm bài.';

function loadJson(relFile) {
    return JSON.parse(fs.readFileSync(path.join(root, relFile), 'utf8'));
}

function createHarness() {
    const nodes = new Map();
    const store = new Map();
    const fetchedFiles = [];

    function makeElement(id = '') {
        const classes = new Set();
        const listeners = {};
        let html = '';
        return {
            id,
            children: [],
            hidden: false,
            disabled: false,
            checked: false,
            value: '',
            innerText: '',
            textContent: '',
            get innerHTML() { return html; },
            set innerHTML(val) { html = String(val); this.children = []; },
            classList: {
                add: (...vals) => vals.forEach(v => classes.add(v)),
                remove: (...vals) => vals.forEach(v => classes.delete(v)),
                contains: val => classes.has(val),
                toggle: (val, force) => {
                    if (force === true) { classes.add(val); return true; }
                    if (force === false) { classes.delete(val); return false; }
                    if (classes.has(val)) { classes.delete(val); return false; }
                    classes.add(val); return true;
                }
            },
            style: { setProperty() {} },
            setAttribute(name, val) {
                if (name === 'hidden') this.hidden = true;
                this[name] = val;
            },
            removeAttribute(name) {
                if (name === 'hidden') this.hidden = false;
                delete this[name];
            },
            addEventListener(type, fn) {
                listeners[type] = listeners[type] || [];
                listeners[type].push(fn);
            },
            click() {
                (listeners.click || []).forEach(fn => fn());
            },
            closest() { return null; },
            appendChild(el) { this.children.push(el); return el; },
            insertAdjacentHTML(_pos, val) { html += String(val); },
            scrollIntoView() {}
        };
    }

    const get = id => {
        if (!nodes.has(id)) nodes.set(id, makeElement(id));
        return nodes.get(id);
    };

    // Pre-seed screen elements with class .man-hinh and default #race-message
    [
        'man-home', 'man-study-hub', 'man-kanji', 'man-hinh-chon-ngay',
        'man-grammar-levels', 'man-hoc-chi-tiet', 'man-luyen-viet',
        'man-test-levels', 'man-test-the-loai', 'man-lam-bai-test',
        'man-n2-vocab', 'man-n2-vocab-quiz'
    ].forEach(id => get(id).classList.add('man-hinh'));

    get('race-message').textContent = DEFAULT_RACE_MESSAGE;
    get('n1-exam-set').value = '01';

    const storage = {
        getItem: k => store.has(k) ? store.get(k) : null,
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k)
    };

    const document = {
        getElementById: get,
        createElement: tag => makeElement(tag),
        addEventListener() {},
        querySelector: selector => {
            if (selector.startsWith('#')) return get(selector.slice(1));
            return makeElement(selector);
        },
        querySelectorAll: selector => {
            if (selector === '.man-hinh') {
                return [...nodes.values()].filter(el => el.classList.contains('man-hinh'));
            }
            if (selector === '.nut-option-test') {
                return get('test-danh-sach-dap-an').children;
            }
            return [];
        }
    };

    const ctx = vm.createContext({
        console,
        localStorage: storage,
        document,
        window: {
            addEventListener() {},
            speechSynthesis: { getVoices: () => [], cancel() {}, speak() {} }
        },
        speechSynthesis: { getVoices: () => [], cancel() {}, speak() {} },
        SpeechSynthesisUtterance: function (text) { this.text = text; },
        setInterval: () => 1,
        clearInterval() {},
        setTimeout: () => 1,
        clearTimeout() {},
        confirm: () => true,
        alert() {},
        fetch: async url => {
            const cleanUrl = String(url).split('?')[0].replace(/^\.\//, '');
            fetchedFiles.push(cleanUrl);
            const fullPath = path.join(root, cleanUrl);
            if (!fs.existsSync(fullPath)) {
                return { ok: false, status: 404, json: async () => { throw new Error(`404 ${cleanUrl}`); } };
            }
            const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
            return { ok: true, status: 200, json: async () => parsed };
        }
    });

    vm.runInContext(source, ctx);

    return {
        ctx,
        get,
        store,
        fetchedFiles,
        run: code => vm.runInContext(code, ctx)
    };
}

async function flushMicrotasks() {
    for (let i = 0; i < 6; i++) {
        await new Promise(resolve => setImmediate(resolve));
    }
}

async function testBug1GrammarKanjiLeak() {
    const env = createHarness();

    // Open Kanji N5 day selector and click Day 1 to enter daily Kanji mode
    env.run("MoChonNgay('n5')");
    await flushMicrotasks();
    const dayButtons = env.get('vung-chua-nut-ngay').children;
    assert.equal(dayButtons.length, 10, 'Expected 10 N5 Kanji day buttons');
    dayButtons[0].click();
    await flushMicrotasks();

    assert.equal(env.run('dangHocTheoNgay'), true, 'Expected dangHocTheoNgay=true inside Kanji Day 1');
    assert.equal(env.run('duLieuHienTai.length'), 10, 'Expected 10 Kanji cards in Day 1');

    // Leaving Kanji Day 1 to handwriting practice and returning must NOT break Kanji daily mode
    env.run("ChuyenTab('man-luyen-viet')");
    assert.equal(env.run('dangHocTheoNgay'), true, 'Switching to man-luyen-viet should preserve dangHocTheoNgay');
    env.run("ChuyenTab('man-hoc-chi-tiet')");
    assert.equal(env.run('dangHocTheoNgay'), true, 'Returning to man-hoc-chi-tiet should preserve dangHocTheoNgay');

    // Switch via bottom nav to Study Hub WITHOUT clicking ThoatHocChiTiet(), then open Grammar N5
    env.fetchedFiles.length = 0;
    env.run("ChuyenTab('man-study-hub')");
    assert.equal(env.run('dangHocTheoNgay'), false, 'ChuyenTab away from study detail must reset dangHocTheoNgay=false');

    await env.run("TaiDuLieuHoc('grammar', 'n5_grammar')");
    await flushMicrotasks();

    assert(
        env.fetchedFiles.includes('n5_grammar.json'),
        `Expected n5_grammar.json to be fetched, got: ${JSON.stringify(env.fetchedFiles)}`
    );
    assert.equal(env.run('dangHocTheoNgay'), false, 'dangHocTheoNgay must be false in Grammar mode');
    assert.equal(env.run('duLieuHienTai.length'), 60, 'Expected all 60 N5 grammar items');
    assert(
        Boolean(env.run('duLieuHienTai[0]?.grammar')),
        'Expected duLieuHienTai[0].grammar to be populated'
    );
    assert.equal(
        env.run('duLieuHienTai[0]?.kanji'),
        undefined,
        'Expected duLieuHienTai[0].kanji to be undefined in Grammar mode'
    );

    // Defense-in-depth: even if dangHocTheoNgay were still true before TaiDuLieuHoc('grammar', ...), Grammar must ignore & reset it
    env.fetchedFiles.length = 0;
    env.run('dangHocTheoNgay = true;');
    await env.run("TaiDuLieuHoc('grammar', 'n5_grammar')");
    await flushMicrotasks();
    assert.equal(env.run('dangHocTheoNgay'), false, 'TaiDuLieuHoc(grammar) must force dangHocTheoNgay=false');
    assert(env.fetchedFiles.includes('n5_grammar.json'), 'TaiDuLieuHoc(grammar) must fetch n5_grammar.json');
    assert.equal(env.run('duLieuHienTai.length'), 60, 'TaiDuLieuHoc(grammar) must load 60 grammar items');
}

async function testBug2VocabTestLoadsMojiGoi() {
    const env = createHarness();
    const n3Expected = env.run("N3_MOJI_BANK.map(([word, reading, meaning]) => ({ word, reading, meaning: word === '乾く' ? 'khô' : meaning }))");

    for (const level of ['n5', 'n4', 'n3', 'n2', 'n1']) {
        env.fetchedFiles.length = 0;
        env.run(`ChonCapDoTest('${level}')`);
        await env.run("KichHoatLamDe('tu-vung')");

        if (level === 'n3') {
            assert(
                !env.fetchedFiles.includes('n3.json'),
                `N3 tu-vung must NOT fetch n3.json, fetched: ${JSON.stringify(env.fetchedFiles)}`
            );
        } else {
            assert(
                env.fetchedFiles.includes(`${level}_moji_goi.json`),
                `${level.toUpperCase()} tu-vung must fetch ${level}_moji_goi.json, fetched: ${JSON.stringify(env.fetchedFiles)}`
            );
            assert(
                !env.fetchedFiles.includes(`${level}.json`),
                `${level.toUpperCase()} tu-vung must NOT fetch Kanji file ${level}.json, fetched: ${JSON.stringify(env.fetchedFiles)}`
            );
        }

        const questions = env.run('mangCauHoiTest');
        assert.equal(questions.length, 10, `${level.toUpperCase()} tu-vung must generate 10 questions`);

        const dataset = level === 'n3' ? n3Expected : loadJson(`${level}_moji_goi.json`);
        const byMeaning = new Map();
        for (const item of dataset) {
            if (!byMeaning.has(item.meaning)) byMeaning.set(item.meaning, []);
            byMeaning.get(item.meaning).push(item);
        }

        for (const q of questions) {
            assert.equal(q.luaChon.length, 4, `${level}: expected 4 options`);
            assert.equal(new Set(q.luaChon).size, 4, `${level}: expected 4 unique options`);
            assert(q.luaChon.every(opt => typeof opt === 'string' && opt.trim().length > 0), `${level}: non-empty options required`);
            assert(q.luaChon.includes(q.dung), `${level}: options must include correct answer`);

            const matchingItems = byMeaning.get(q.dung) || [];
            assert(
                matchingItems.length > 0,
                `${level}: answer "${q.dung}" did not match any exact vocab meaning in dataset (parenthesis stripping or Kanji file leak)`
            );
            assert(
                typeof q.explanation === 'string' && q.explanation.length > 0,
                `${level}: expected non-empty explanation for vocab question`
            );
            const matched = matchingItems.find(
                item => q.explanation.includes(item.word) && q.explanation.includes(item.reading)
            );
            assert(
                Boolean(matched),
                `${level}: explanation "${q.explanation}" must include vocab word & reading`
            );
        }
    }
}

async function testBug3SingleFisherYatesTronMang() {
    const declarations = source.match(/\bfunction\s+TronMang\b/g) || [];
    assert.equal(
        declarations.length,
        1,
        `Expected exactly 1 "function TronMang" declaration in script.js, found ${declarations.length}`
    );

    const env = createHarness();
    const fnSrc = env.run('TronMang.toString()');
    assert(
        !fnSrc.includes('.sort('),
        `Active TronMang must be Fisher-Yates, NOT Array.prototype.sort: ${fnSrc}`
    );

    // Non-mutation, multiset preservation, edge cases
    const orig = [1, 2, 3, 4, 5];
    const snapshot = [...orig];
    env.ctx.__orig = orig;
    const shuffled = env.run('TronMang(__orig)');
    assert.deepEqual(orig, snapshot, 'TronMang must not mutate original array');
    assert.deepEqual([...shuffled].sort((a, b) => a - b), [1, 2, 3, 4, 5], 'TronMang must preserve elements');

    const dupOrig = [1, 1, 2, 3, 3];
    env.ctx.__dup = dupOrig;
    const dupShuffled = env.run('TronMang(__dup)');
    assert.deepEqual([...dupShuffled].sort((a, b) => a - b), [1, 1, 2, 3, 3], 'TronMang must preserve exact multiset');
    assert.deepEqual([...env.run('TronMang([])')], [], 'TronMang([]) must return []');
    assert.deepEqual([...env.run('TronMang([42])')], [42], 'TronMang([42]) must return [42]');

    // Positional uniformity check over 6,000 runs (expected 1200 per cell, sigma ~31)
    const runs = 6000;
    const n = 5;
    const counts = Array.from({ length: n }, () => Array(n).fill(0));
    const tronMang = env.run('TronMang');
    const input = [0, 1, 2, 3, 4];
    for (let r = 0; r < runs; r++) {
        const out = tronMang(input);
        for (let pos = 0; pos < n; pos++) {
            counts[out[pos]][pos]++;
        }
    }
    const minAllowed = 1040;
    const maxAllowed = 1360;
    for (let elem = 0; elem < n; elem++) {
        for (let pos = 0; pos < n; pos++) {
            const c = counts[elem][pos];
            assert(
                c >= minAllowed && c <= maxAllowed,
                `TronMang positional bias detected: element ${elem} at index ${pos} occurred ${c}/${runs} times (expected ~1200, bounds [${minAllowed}, ${maxAllowed}])`
            );
        }
    }
}

async function testBug4RaceMessageReset() {
    const env = createHarness();

    // Start N1 Beta 01 mock exam and confirm N1-BETA-01 banner is shown
    env.run("ChonCapDoTest('n1')");
    await env.run("BatDauThiThu('n1')");
    const mockMsg = env.get('race-message').textContent;
    assert(mockMsg.includes('N1-BETA-01'), `Expected N1-BETA-01 in #race-message, got "${mockMsg}"`);

    // Pause & resume N1 mock exam MUST still restore the N1-BETA-01 banner cleanly
    env.run('thoiGianTestConLai = 6500; TamDungThiThu();');
    env.run("ChonCapDoTest('n1'); TiepTucThiThuDaLuu();");
    const resumedMsg = env.get('race-message').textContent;
    assert(
        resumedMsg.includes('N1-BETA-01') && resumedMsg.includes('Đã khôi phục bài làm.'),
        `Expected resumed N1-BETA-01 banner, got "${resumedMsg}"`
    );

    // Cancel via HuyBaiTest() -> #race-message must reset to default
    env.run('HuyBaiTest()');
    assert.equal(
        env.get('race-message').textContent,
        DEFAULT_RACE_MESSAGE,
        `HuyBaiTest() must reset #race-message to default, got "${env.get('race-message').textContent}"`
    );

    // Start N5 han-viet quiz -> must show default message and NOT N1-BETA-01
    env.run("ChonCapDoTest('n5')");
    await env.run("KichHoatLamDe('han-viet')");
    assert.equal(
        env.get('race-message').textContent,
        DEFAULT_RACE_MESSAGE,
        `N5 han-viet quiz must show default #race-message, got "${env.get('race-message').textContent}"`
    );
    assert(!env.get('race-message').textContent.includes('N1-BETA-01'));

    // Even if switching straight from an active N1 mock exam into N5 tu-vung quiz (without HuyBaiTest),
    // BatDauDuongDuaTest() must reset #race-message to default!
    env.run("ChonCapDoTest('n1')");
    await env.run("BatDauThiThu('n1')");
    assert(env.get('race-message').textContent.includes('N1-BETA-01'));
    env.run("ChonCapDoTest('n5')");
    await env.run("KichHoatLamDe('tu-vung')");
    assert.equal(
        env.get('race-message').textContent,
        DEFAULT_RACE_MESSAGE,
        `N5 tu-vung quiz must reset #race-message to default, got "${env.get('race-message').textContent}"`
    );
    assert(!env.get('race-message').textContent.includes('N1-BETA-01'));
}

(async () => {
    const tests = [
        ['Bug 1: Grammar tab Kanji leak (dangHocTheoNgay)', testBug1GrammarKanjiLeak],
        ['Bug 2: Vocab test loads *_moji_goi.json / N3_MOJI_BANK', testBug2VocabTestLoadsMojiGoi],
        ['Bug 3: Single Fisher-Yates TronMang', testBug3SingleFisherYatesTronMang],
        ['Bug 4: #race-message reset & pause/resume', testBug4RaceMessageReset]
    ];

    let failures = 0;
    for (const [name, fn] of tests) {
        try {
            await fn();
            console.log(`PASS: ${name}`);
        } catch (err) {
            failures++;
            console.error(`FAIL: ${name}`);
            console.error(`  -> ${err.message}`);
        }
    }

    if (failures > 0) {
        console.error(`\nSUMMARY: ${tests.length - failures}/${tests.length} passed, ${failures} FAILED.`);
        process.exitCode = 1;
    } else {
        console.log(`\nSUMMARY: ${tests.length}/${tests.length} M2.1 bugfix tests PASSED.`);
    }
})();
