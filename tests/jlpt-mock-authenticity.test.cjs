'use strict';

// Comprehensive JLPT N5-N1 Authentic Mock Exam Verification Suite (pure Node.js built-ins).
// Verifies exact official JLPT quotas, timers, Japanese-only prompts, ★ star-ordering validity,
// intact passageId grouping across multiple rotations, N4 sentence-context Mondai 1,
// authentic fixed N3-01 & N3-02 banks, N2 Mondai 9 non-mixing, and unified post-exam review.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const scriptSource = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const htmlSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const VN_DIACRITIC_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ]/;

function loadJson(rel) {
    return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function createEnv() {
    const store = new Map();
    const storage = {
        getItem: k => store.get(k) ?? null,
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: k => store.delete(k)
    };
    const nodes = new Map();
    function makeEl() {
        const classes = new Set();
        let html = '';
        return {
            children: [],
            hidden: false,
            disabled: false,
            innerText: '',
            textContent: '',
            value: '01',
            get innerHTML() { return html; },
            set innerHTML(v) { html = String(v); this.children = []; },
            classList: {
                add: (...vs) => vs.forEach(x => classes.add(x)),
                remove: (...vs) => vs.forEach(x => classes.delete(x)),
                contains: v => classes.has(v),
                toggle: v => (classes.has(v) ? classes.delete(v) : classes.add(v))
            },
            style: { setProperty() {} },
            setAttribute() {},
            closest() { return null; },
            appendChild(e) { this.children.push(e); },
            insertAdjacentHTML(_pos, v) { html += String(v); }
        };
    }
    const get = id => {
        if (!nodes.has(id)) nodes.set(id, makeEl());
        return nodes.get(id);
    };
    const document = {
        getElementById: get,
        createElement: makeEl,
        addEventListener() {},
        querySelector: () => null,
        querySelectorAll: sel => (sel === '.nut-option-test' ? get('test-danh-sach-dap-an').children : [])
    };
    const fetchedUrls = [];
    const ctx = vm.createContext({
        console,
        localStorage: storage,
        document,
        window: { addEventListener() {} },
        speechSynthesis: { getVoices: () => [], cancel() {} },
        setInterval: () => 1,
        clearInterval() {},
        setTimeout: () => 1,
        clearTimeout() {},
        confirm: () => false,
        alert() {},
        fetch: async url => {
            fetchedUrls.push(String(url));
            const cleanPath = String(url).replace(/^\.\//, '').split('?')[0];
            const fullPath = path.join(root, cleanPath);
            if (!fs.existsSync(fullPath)) return { ok: false, status: 404, json: async () => null };
            return { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(fullPath, 'utf8')) };
        }
    });
    vm.runInContext(scriptSource, ctx);
    return {
        run: code => vm.runInContext(code, ctx),
        ctx,
        get,
        storage,
        fetchedUrls
    };
}

function assertContiguousPassageGroups(questions, label) {
    const seenFinished = new Set();
    let prevPid = null;
    for (const q of questions) {
        const pid = q.passageId || null;
        if (pid !== prevPid) {
            if (prevPid) seenFinished.add(prevPid);
            if (pid) assert(!seenFinished.has(pid), `${label}: passageId "${pid}" was split non-contiguously`);
            prevPid = pid;
        }
    }
}

function assertNoVietnameseInPrompt(questions, label) {
    for (const q of questions) {
        assert(!VN_DIACRITIC_RE.test(q.instruction || ''), `${label}: Vietnamese leaked in instruction: ${q.instruction}`);
        assert(!VN_DIACRITIC_RE.test(q.cauHoiText || ''), `${label}: Vietnamese leaked in question: ${q.cauHoiText}`);
        for (const opt of q.luaChon) {
            assert(!VN_DIACRITIC_RE.test(opt), `${label}: Vietnamese leaked in option: ${opt}`);
        }
        assert.equal(q.luaChon.length, 4, `${label}: expected 4 options for ${q.key}`);
        assert.equal(new Set(q.luaChon).size, 4, `${label}: duplicate options for ${q.key}`);
        assert(q.luaChon.includes(q.dung), `${label}: correct answer missing from options for ${q.key}`);
        assert(q.explanation && q.explanation.trim().length > 0, `${label}: missing explanation for ${q.key}`);
    }
}

(async () => {
    // ---------------------------------------------------------------------
    // 1. Static JSON data integrity checks (N5, N4, N3, N2, N1)
    // ---------------------------------------------------------------------
    // N5: e-order-05 no duplicate します, index.html states 60 phút
    const n5All = [...loadJson('n5_mock_july_style.json'), ...loadJson('n5_mock_bank_extra.json')];
    const eOrder05 = n5All.find(x => x.id === 'e-order-05');
    assert(eOrder05, 'N5 e-order-05 exists');
    assert(!eOrder05.question.includes('します'), 'N5 e-order-05 stem must not duplicate します');
    assert(htmlSource.includes('43 câu/10 Mondai/60 phút'), 'index.html N5 roadmap must state 60 phút');
    assert(!htmlSource.includes('43 câu/10 Mondai/105 phút'), 'index.html must not state 105 phút for N5');

    // N4: 21 authentic sentence-context Mondai 1 items, fixed n4-order-03/04, no <small>〔...〕</small>
    const n4Banks = [
        ...loadJson('n4_mock_official_bank.json'),
        ...loadJson('n4_mock_set02_bank.json'),
        ...loadJson('n4_mock_set03_bank.json')
    ];
    const n4M1 = n4Banks.filter(x => x.section === '文字・語彙｜問題1　漢字の読み方');
    assert.equal(n4M1.length, 21, 'N4 must have 21 sentence-context Mondai 1 items');
    for (const item of n4M1) {
        assert(item.question.includes('<u>'), `N4 M1 ${item.id} must have <u> underline`);
        assert(!item.question.includes('の読み方を選んでください'), `N4 M1 ${item.id} must be in a real sentence`);
    }
    const n4Ord03 = n4Banks.find(x => x.id === 'n4-order-03');
    assert(n4Ord03.options.includes('読み') && !n4Ord03.options.includes('読む'), 'N4 n4-order-03 must use 読み, not 読む');
    for (const ord of n4Banks.filter(x => x.section.includes('文の組み立て'))) {
        assert(!ord.question.includes('<small>〔'), `N4 ${ord.id} must not leak fixed-order <small> hint`);
    }

    // N2: fixed n2-21-g8-04, no <small>〔...〕</small>, connected Mondai 9 passages with passageId
    const n2Set1 = loadJson('n2_mock_verified_core.json');
    const n2Set2 = loadJson('n2_mock_set02_core.json');
    const n2g804 = n2Set1.find(x => x.id === 'n2-21-g8-04');
    assert(!n2g804.question.includes('ありません'), 'N2 n2-21-g8-04 must end with ません (ほかなりません)');
    for (const item of [...n2Set1, ...n2Set2].filter(x => x.section.includes('問題8'))) {
        assert(!item.question.includes('<small>〔'), `N2 ${item.id} must not leak fixed-order <small> hint`);
    }
    assert(n2Set1.filter(x => x.section.includes('問題9')).every(x => x.passageId === 'n2-g9-rakugo'));
    assert(n2Set2.filter(x => x.section.includes('問題9')).every(x => x.passageId === 'n2-g9-library'));

    // N3: 2 authentic fixed banks (N3-01 & N3-02), 74Q / 12 Mondai / 100m, distinct IDs & questions
    const n3Set1 = loadJson('n3_mock_01.json');
    const n3Set2 = loadJson('n3_mock_02.json');
    for (const bank of [n3Set1, n3Set2]) {
        assert.equal(bank.minutes, 100);
        assert.deepEqual(
            bank.sections.map(s => s.groups.flatMap(g => g.questions).length),
            [8, 6, 11, 5, 5, 13, 5, 5, 4, 6, 4, 2]
        );
        // Verify authentic long reading >= 550 chars & info retrieval >= 350 chars
        assert(bank.sections[10].groups[0].passage.length >= 550, `${bank.code} long reading should be >= 550 chars`);
        assert(bank.sections[11].groups[0].passage.length >= 350, `${bank.code} info retrieval should be >= 350 chars`);
        // Verify 5 ★ star-ordering questions
        for (const q of bank.sections[6].groups[0].questions) {
            assert(q[0].includes('★'), `${bank.code} Mondai 2 must have ★: ${q[0]}`);
            assert(!q[0].includes('<small>〔'), `${bank.code} Mondai 2 must not leak <small> hint`);
        }
    }

    // ---------------------------------------------------------------------
    // 2. Runtime BatDauThiThu verification across ALL 5 levels (N5..N1)
    // ---------------------------------------------------------------------
    const env = createEnv();

    // --- N5: 3 consecutive rotations ---
    for (let round = 1; round <= 3; round++) {
        await env.run("BatDauThiThu('n5')");
        const qs = env.run('mangCauHoiTest');
        assert.equal(qs.length, 43, `N5 round ${round}: expected 43 questions`);
        assert.equal(env.run('tongThoiGianTest'), 3600, `N5 round ${round}: expected 60 min (3600s)`);
        assertNoVietnameseInPrompt(qs, `N5-r${round}`);
        assertContiguousPassageGroups(qs, `N5-r${round}`);
        const m3 = qs.filter(q => q.section === '文法｜問題3　文章の文法');
        assert.equal(m3.length, 4);
        assert.equal(new Set(m3.map(q => q.passageId)).size, 1, `N5 round ${round}: M3 must be 1 intact passage`);
        assert(m3[0].passageId, `N5 round ${round}: M3 must have passageId`);
    }

    // --- N4: 5 consecutive rotations ---
    env.fetchedUrls.length = 0;
    for (let round = 1; round <= 5; round++) {
        await env.run("BatDauThiThu('n4')");
        const qs = env.run('mangCauHoiTest');
        assert.equal(qs.length, 57, `N4 round ${round}: expected 57 questions`);
        assert.equal(env.run('tongThoiGianTest'), 4800, `N4 round ${round}: expected 80 min (4800s)`);
        assertNoVietnameseInPrompt(qs, `N4-r${round}`);
        assertContiguousPassageGroups(qs, `N4-r${round}`);
        const m1 = qs.filter(q => q.section === '文字・語彙｜問題1　漢字の読み方');
        assert.equal(m1.length, 7);
        assert(m1.every(q => q.cauHoiText.includes('<u>') && !q.cauHoiText.includes('の読み方を選んでください')));
        const m3 = qs.filter(q => q.section === '文法｜問題3　文章の文法');
        assert.equal(m3.length, 4);
        assert.equal(new Set(m3.map(q => q.passageId)).size, 1, `N4 round ${round}: M3 must be 1 intact passage`);
    }
    assert(!env.fetchedUrls.some(u => u.includes('n4_quiz.json')), 'N4 mock must NOT fetch n4_quiz.json');

    // --- N3: both fixed sets N3-01 and N3-02 ---
    const n3SeenCodes = [];
    for (let round = 1; round <= 2; round++) {
        await env.run("BatDauThiThu('n3')");
        const code = env.run('maDeThiThuHienTai');
        n3SeenCodes.push(code);
        const qs = env.run('mangCauHoiTest');
        assert.equal(qs.length, 74, `N3 ${code}: expected 74 questions`);
        assert.equal(env.run('tongThoiGianTest'), 6000, `N3 ${code}: expected 100 min (6000s)`);
        assertNoVietnameseInPrompt(qs, `N3-${code}`);
        assertContiguousPassageGroups(qs, `N3-${code}`);
        const m2 = qs.filter(q => q.section === '文法｜問題2　文の文法2');
        assert.equal(m2.length, 5);
        assert(m2.every(q => q.cauHoiText.includes('★')), `N3 ${code}: all 5 M2 questions must be ★ star-ordering`);
        const m3 = qs.filter(q => q.section === '文法｜問題3　文章の文法');
        assert.equal(m3.length, 5);
        assert.equal(new Set(m3.map(q => q.passageId)).size, 1, `N3 ${code}: M3 must be 1 intact passage`);
    }
    assert.deepEqual(n3SeenCodes, ['N3-01', 'N3-02'], 'N3 must rotate cleanly through N3-01 and N3-02');

    // --- N2: all 9 rotations including combined sets N2-03..09 ---
    for (let round = 1; round <= 9; round++) {
        await env.run("BatDauThiThu('n2')");
        const qs = env.run('mangCauHoiTest');
        assert.equal(qs.length, 71, `N2 round ${round}: expected 71 questions`);
        assert.equal(env.run('tongThoiGianTest'), 6300, `N2 round ${round}: expected 105 min (6300s)`);
        assertNoVietnameseInPrompt(qs, `N2-r${round}`);
        assertContiguousPassageGroups(qs, `N2-r${round}`);
        const m9 = qs.filter(q => q.section === '文法｜問題9　文章の文法');
        assert.equal(m9.length, 4);
        assert.equal(new Set(m9.map(q => q.passageId)).size, 1, `N2 round ${round}: M9 must NEVER mix 2 passages`);
    }

    // --- N1: stays intact (68Q / 110m) ---
    await env.run("BatDauThiThu('n1')");
    assert.equal(env.run('mangCauHoiTest.length'), 68);
    assert.equal(env.run('tongThoiGianTest'), 6600);
    assertNoVietnameseInPrompt(env.run('mangCauHoiTest'), 'N1-01');

    // --- Unified post-exam Vietnamese review works for N5, N4, N3, N2, N1 ---
    for (const [level, expectedLen] of [['n5', 43], ['n4', 57], ['n3', 74], ['n2', 71], ['n1', 68]]) {
        await env.run(`BatDauThiThu('${level}')`);
        assert.equal(env.run('HtmlLoiGiaiThiThu()'), '', `${level}: review must stay hidden during exam`);
        env.run('thoiGianTestConLai = 0; HetGioLamTest()');
        const reviewHtml = env.run('HtmlLoiGiaiThiThu()');
        const count = (reviewHtml.match(/<summary>Câu /g) || []).length;
        assert.equal(count, expectedLen, `${level}: post-exam review must list all ${expectedLen} questions`);
    }

    console.log('PASS: Authentic JLPT Mock Verification (N5 43Q/60m, N4 57Q/80m, N3 74Q/100m x2, N2 71Q/105m x9, N1 68Q/110m; 0 VN leaks; intact passages; valid ★; unified review).');
})().catch(err => {
    console.error(err);
    process.exitCode = 1;
});
