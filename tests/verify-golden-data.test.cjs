'use strict';

// Automated self-test for tests/verify-golden-data.cjs.
// Pure Node.js built-ins ONLY; uses isolated temporary fixtures and cleans up in finally.

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const VERIFIER_SCRIPT = path.resolve(__dirname, 'verify-golden-data.cjs');

function sha256(buf) {
    return crypto.createHash('sha256').update(buf).digest('hex');
}

function writeFileEnsureDir(filePath, content) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
}

function buildFixture(baseDir) {
    const dataRoot = path.join(baseDir, 'repo');
    const manifestPath = path.join(baseDir, 'manifest.json');
    fs.mkdirSync(dataRoot, { recursive: true });

    const filesSpec = [
        {
            relative_path: 'han_viet_map.json',
            content: Buffer.from(JSON.stringify({ '日': 'NHẬT', '本': 'BẢN' }, null, 2), 'utf8'),
            top_level_type: 'object',
            record_count: 2
        },
        {
            relative_path: 'n5.json',
            content: Buffer.from(JSON.stringify([{ kanji: '日' }, { kanji: '月' }, { kanji: '火' }]), 'utf8'),
            top_level_type: 'array',
            record_count: 3
        },
        {
            relative_path: 'n1_mock_01.json',
            content: Buffer.from(JSON.stringify({
                code: 'N1-TEST',
                sections: [
                    { groups: [{ questions: [['q1', ['a', 'b', 'c', 'd'], 0, 'exp1']] }] },
                    { groups: [{ questions: [['q2', ['a', 'b', 'c', 'd'], 1, 'exp2']] }] }
                ]
            }), 'utf8'),
            top_level_type: 'object',
            record_count: 2,
            nested_question_count: 2
        },
        {
            relative_path: 'reading/n5.json',
            content: Buffer.from(JSON.stringify([
                { id: 1, title: 'Bai 1', questions: [{ q: 'A' }, { q: 'B' }] }
            ]), 'utf8'),
            top_level_type: 'array',
            record_count: 1,
            nested_question_count: 2
        }
    ];

    const manifestFiles = [];
    for (const spec of filesSpec) {
        writeFileEnsureDir(path.join(dataRoot, spec.relative_path), spec.content);
        const entry = {
            relative_path: spec.relative_path,
            size_bytes: spec.content.length,
            sha256: sha256(spec.content),
            json_parse_status: 'valid',
            top_level_type: spec.top_level_type,
            record_count: spec.record_count
        };
        if (spec.nested_question_count !== undefined) {
            entry.nested_question_count = spec.nested_question_count;
        }
        manifestFiles.push(entry);
    }

    const manifest = {
        schema_version: '1.0.0',
        source_repo: dataRoot,
        source_branch: 'main',
        source_commit: '0000000000000000000000000000000000000000',
        total_files: manifestFiles.length,
        total_size_bytes: manifestFiles.reduce((s, f) => s + f.size_bytes, 0),
        files: manifestFiles
    };

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    return { dataRoot, manifestPath };
}

function runVerifier(dataRoot, manifestPath, extraArgs = []) {
    const res = spawnSync(
        process.execPath,
        [VERIFIER_SCRIPT, '--root', dataRoot, '--manifest', manifestPath, '--json', ...extraArgs],
        { encoding: 'utf8' }
    );
    assert.equal(res.error, undefined, `Verifier process failed to spawn: ${res.error}`);
    let parsed = null;
    if (res.stdout && res.stdout.trim().startsWith('{')) {
        parsed = JSON.parse(res.stdout);
    }
    return { status: res.status, stdout: res.stdout, stderr: res.stderr, report: parsed };
}

function withTempFixture(fn) {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jlpt-golden-test-'));
    try {
        const fixture = buildFixture(tmpDir);
        fn({ ...fixture, tmpDir });
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
}

const results = [];
function testCase(name, fn) {
    withTempFixture(fn);
    results.push(name);
}

// 1. Clean match -> exit 0 + markdown report generation
testCase('1. clean match exits 0 and writes markdown report', ({ dataRoot, manifestPath, tmpDir }) => {
    const mdOut = path.join(tmpDir, 'out', 'report.md');
    const { status, report } = runVerifier(dataRoot, manifestPath, ['--markdown-out', mdOut]);
    assert.equal(status, 0);
    assert.equal(report.status, 'PASS');
    assert.equal(report.summary.expected_files, 4);
    assert.equal(report.summary.verified_ok_files, 4);
    assert.equal(report.summary.missing, 0);
    assert.equal(report.summary.changed, 0);
    assert.equal(report.summary.added, 0);
    assert.equal(report.summary.renamed, 0);
    assert.equal(report.summary.encoding_errors, 0);
    assert.equal(report.summary.json_parse_errors, 0);
    assert.equal(report.summary.count_mismatches, 0);
    assert(fs.existsSync(mdOut));
    const md = fs.readFileSync(mdOut, 'utf8');
    assert(md.includes('**PASS**'));
    assert(md.includes('`reading/n5.json`'));
});

// 2. Modified 1 byte -> exit 1, reports changed, does NOT repair source file
testCase('2. modified 1 byte exits 1, reports changed, and leaves source untouched', ({ dataRoot, manifestPath }) => {
    const target = path.join(dataRoot, 'n5.json');
    const original = fs.readFileSync(target);
    const modified = Buffer.concat([original, Buffer.from(' ')]); // +1 trailing space (still valid JSON!)
    fs.writeFileSync(target, modified);

    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.status, 'FAIL');
    assert.equal(report.changed.length, 1);
    assert.equal(report.changed[0].relative_path, 'n5.json');
    assert.equal(report.changed[0].expected_size_bytes, original.length);
    assert.equal(report.changed[0].actual_size_bytes, modified.length);
    // Strict read-only check: file bytes on disk MUST remain exactly `modified`
    assert.deepEqual(fs.readFileSync(target), modified);
});

// 3. Deleted file -> exit 1, reports missing
testCase('3. deleted file exits 1 and reports missing', ({ dataRoot, manifestPath }) => {
    fs.unlinkSync(path.join(dataRoot, 'reading/n5.json'));
    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.missing.length, 1);
    assert.equal(report.missing[0].relative_path, 'reading/n5.json');
    assert.equal(report.renamed.length, 0);
});

// 4. Unexpected added .json file -> exit 1, reports added
testCase('4. unexpected added .json file exits 1 and reports added', ({ dataRoot, manifestPath }) => {
    writeFileEnsureDir(path.join(dataRoot, 'extra_untracked.json'), JSON.stringify([1, 2, 3]));
    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.added.length, 1);
    assert.equal(report.added[0].relative_path, 'extra_untracked.json');
    assert.equal(report.missing.length, 0);
    assert.equal(report.renamed.length, 0);
});

// 5. Renamed file (same SHA-256, different filename) -> exit 1, reports renamed
testCase('5. renamed file (same SHA-256) exits 1 and reports renamed', ({ dataRoot, manifestPath }) => {
    fs.renameSync(path.join(dataRoot, 'n5.json'), path.join(dataRoot, 'n5_renamed.json'));
    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.renamed.length, 1);
    assert.equal(report.renamed[0].from, 'n5.json');
    assert.equal(report.renamed[0].to, 'n5_renamed.json');
    assert.equal(report.missing.length, 0);
    assert.equal(report.added.length, 0);
});

// 6. Invalid UTF-8 bytes (0xff, 0xfe) -> exit 1, reports encoding_errors
testCase('6. invalid UTF-8 bytes exit 1 and report encoding_errors', ({ dataRoot, manifestPath }) => {
    const target = path.join(dataRoot, 'han_viet_map.json');
    const badBytes = Buffer.from([0xff, 0xfe]);
    fs.writeFileSync(target, badBytes);
    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.encoding_errors.length, 1);
    assert.equal(report.encoding_errors[0].relative_path, 'han_viet_map.json');
    assert.equal(report.json_parse_errors.length, 0);
    // Strict read-only check
    assert.deepEqual(fs.readFileSync(target), badBytes);
});

// 7. Invalid JSON syntax ("{broken") -> exit 1, reports json_parse_errors
testCase('7. invalid JSON syntax exits 1 and reports json_parse_errors', ({ dataRoot, manifestPath }) => {
    const target = path.join(dataRoot, 'n5.json');
    fs.writeFileSync(target, '{broken', 'utf8');
    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.encoding_errors.length, 0);
    assert.equal(report.json_parse_errors.length, 1);
    assert.equal(report.json_parse_errors[0].relative_path, 'n5.json');
    // Strict read-only check
    assert.equal(fs.readFileSync(target, 'utf8'), '{broken');
});

// 8. Root package.json, package-lock.json, node_modules/*.json, tmp/*.json are safely ignored
testCase('8. root package.json, package-lock.json, node_modules/*.json, tmp/*.json ignored', ({ dataRoot, manifestPath }) => {
    writeFileEnsureDir(path.join(dataRoot, 'package.json'), JSON.stringify({ name: 'test' }));
    writeFileEnsureDir(path.join(dataRoot, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3 }));
    writeFileEnsureDir(path.join(dataRoot, 'node_modules/some-pkg/package.json'), JSON.stringify({ name: 'some-pkg' }));
    writeFileEnsureDir(path.join(dataRoot, 'tmp/debug.json'), JSON.stringify({ ok: true }));

    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 0);
    assert.equal(report.status, 'PASS');
    assert.equal(report.summary.discovered_files, 4);
    assert.equal(report.added.length, 0);
});

// 9. Record count discrepancy detection
testCase('9. record count mismatch exits 1 and reports count_mismatches', ({ dataRoot, manifestPath }) => {
    const target = path.join(dataRoot, 'n5.json');
    fs.writeFileSync(target, JSON.stringify([{ kanji: '日' }]), 'utf8');
    const { status, report } = runVerifier(dataRoot, manifestPath);
    assert.equal(status, 1);
    assert.equal(report.count_mismatches.length, 1);
    assert.equal(report.count_mismatches[0].relative_path, 'n5.json');
    assert.equal(report.count_mismatches[0].expected_record_count, 3);
    assert.equal(report.count_mismatches[0].actual_record_count, 1);
});

console.log(`PASS: ${results.length}/${results.length} Golden Data Verifier self-tests passed:`);
results.forEach(name => console.log(`  - ${name}`));
