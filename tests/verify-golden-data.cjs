'use strict';

// Repeatable, strictly read-only Golden Data Verification Tool for JLPT Master N5-N1 (hockanji.v2).
// Pure Node.js built-ins ONLY (zero external dependencies).
// Usage:
//   node tests/verify-golden-data.cjs [--root <dir>] [--manifest <file>] [--json] [--markdown-out <file>]

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { parseArgs } = require('node:util');

const DEFAULT_ROOT = path.resolve(__dirname, '..');
const DEFAULT_MANIFEST = path.resolve('D:\\AI-Development\\reports\\JLPT_M2\\GOLDEN_DATA_MANIFEST_V2.json');

const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'tmp']);
const EXCLUDED_ROOT_FILES = new Set(['package.json', 'package-lock.json']);

function toPosixRelative(rootDir, fullPath) {
    return path.relative(rootDir, fullPath).split(path.sep).join('/');
}

function normalizeManifestPath(relPath) {
    return String(relPath).replace(/\\/g, '/').replace(/^\.\//, '');
}

function sha256Buffer(buf) {
    return crypto.createHash('sha256').update(buf).digest('hex');
}

function analyzeParsedJson(parsed) {
    if (Array.isArray(parsed)) {
        let nestedQuestionCount = null;
        if (parsed.length > 0 && parsed.every(item => item && typeof item === 'object' && Array.isArray(item.passages))) {
            nestedQuestionCount = parsed.reduce((packSum, pack) => {
                return packSum + pack.passages.reduce((passageSum, passage) => {
                    return passageSum + (Array.isArray(passage.questions) ? passage.questions.length : 0);
                }, 0);
            }, 0);
        } else if (parsed.length > 0 && parsed.every(item => item && typeof item === 'object' && Array.isArray(item.questions))) {
            nestedQuestionCount = parsed.reduce((sum, item) => sum + item.questions.length, 0);
        }

        const result = {
            top_level_type: 'array',
            record_count: parsed.length
        };
        if (nestedQuestionCount !== null) {
            result.nested_question_count = nestedQuestionCount;
        }
        return result;
    }

    if (parsed !== null && typeof parsed === 'object') {
        if (Array.isArray(parsed.sections)) {
            const nestedQuestionCount = parsed.sections.reduce((sectionSum, section) => {
                const groups = Array.isArray(section.groups) ? section.groups : [];
                return sectionSum + groups.reduce((groupSum, group) => {
                    return groupSum + (Array.isArray(group.questions) ? group.questions.length : 0);
                }, 0);
            }, 0);
            return {
                top_level_type: 'object',
                record_count: nestedQuestionCount,
                nested_question_count: nestedQuestionCount
            };
        }
        return {
            top_level_type: 'object',
            record_count: Object.keys(parsed).length
        };
    }

    return {
        top_level_type: parsed === null ? 'null' : typeof parsed,
        record_count: 1
    };
}

function discoverJsonFiles(rootDir) {
    const files = [];
    const symlinkErrors = [];

    function walk(currentDir) {
        const entries = fs.readdirSync(currentDir).sort((a, b) => a.localeCompare(b));
        for (const name of entries) {
            const fullPath = path.join(currentDir, name);
            const relPosix = toPosixRelative(rootDir, fullPath);
            const stat = fs.lstatSync(fullPath);

            if (stat.isSymbolicLink()) {
                // Never follow symlinks inside the data tree; fail verification explicitly.
                if (EXCLUDED_DIRS.has(name) && path.dirname(fullPath) === rootDir) {
                    continue;
                }
                symlinkErrors.push({
                    relative_path: relPosix,
                    error: 'Unexpected symbolic link detected; symlinks are disallowed in Golden Data verification.'
                });
                continue;
            }

            if (stat.isDirectory()) {
                if (EXCLUDED_DIRS.has(name)) {
                    continue;
                }
                walk(fullPath);
                continue;
            }

            if (stat.isFile()) {
                if (!name.toLowerCase().endsWith('.json')) {
                    continue;
                }
                if (!relPosix.includes('/') && EXCLUDED_ROOT_FILES.has(name.toLowerCase())) {
                    continue;
                }
                files.push({ relative_path: relPosix, full_path: fullPath });
            }
        }
    }

    walk(rootDir);
    files.sort((a, b) => a.relative_path.localeCompare(b.relative_path));
    symlinkErrors.sort((a, b) => a.relative_path.localeCompare(b.relative_path));
    return { files, symlinkErrors };
}

function inspectJsonFile(entry) {
    const buf = fs.readFileSync(entry.full_path);
    const sizeBytes = buf.length;
    const sha256 = sha256Buffer(buf);
    const result = {
        relative_path: entry.relative_path,
        size_bytes: sizeBytes,
        sha256,
        utf8_valid: false,
        json_valid: false,
        encoding_error: null,
        json_parse_error: null,
        top_level_type: null,
        record_count: null,
        nested_question_count: undefined
    };

    let text;
    try {
        const decoder = new TextDecoder('utf-8', { fatal: true });
        text = decoder.decode(buf);
        result.utf8_valid = true;
    } catch (err) {
        result.encoding_error = err instanceof Error ? err.message : String(err);
        return result;
    }

    try {
        const parsed = JSON.parse(text);
        result.json_valid = true;
        const stats = analyzeParsedJson(parsed);
        result.top_level_type = stats.top_level_type;
        result.record_count = stats.record_count;
        if (stats.nested_question_count !== undefined) {
            result.nested_question_count = stats.nested_question_count;
        }
    } catch (err) {
        result.json_parse_error = err instanceof Error ? err.message : String(err);
    }

    return result;
}

function loadManifest(manifestPath) {
    const resolved = path.resolve(manifestPath);
    if (!fs.existsSync(resolved)) {
        throw new Error(`Manifest file not found: ${resolved}`);
    }
    const stat = fs.lstatSync(resolved);
    if (stat.isSymbolicLink() || !stat.isFile()) {
        throw new Error(`Manifest path must be a regular file: ${resolved}`);
    }
    const raw = fs.readFileSync(resolved);
    const text = new TextDecoder('utf-8', { fatal: true }).decode(raw);
    const manifest = JSON.parse(text);
    if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.files)) {
        throw new Error(`Invalid manifest schema: expected top-level object with files[] array in ${resolved}`);
    }
    return { resolved, manifest };
}

function verifyGoldenData(options = {}) {
    const rootDir = path.resolve(options.root || DEFAULT_ROOT);
    const manifestPath = path.resolve(options.manifest || DEFAULT_MANIFEST);

    if (!fs.existsSync(rootDir) || !fs.statSync(rootDir).isDirectory()) {
        throw new Error(`Source root directory not found: ${rootDir}`);
    }

    const { resolved: resolvedManifestPath, manifest } = loadManifest(manifestPath);
    const { files: discoveredFiles, symlinkErrors } = discoverJsonFiles(rootDir);

    const manifestMap = new Map();
    for (const item of manifest.files) {
        const rel = normalizeManifestPath(item.relative_path);
        manifestMap.set(rel, { ...item, relative_path: rel });
    }

    const actualMap = new Map();
    const encodingErrors = [];
    const jsonParseErrors = [];

    for (const fileEntry of discoveredFiles) {
        const inspected = inspectJsonFile(fileEntry);
        actualMap.set(inspected.relative_path, inspected);
        if (!inspected.utf8_valid) {
            encodingErrors.push({
                relative_path: inspected.relative_path,
                error: inspected.encoding_error
            });
        } else if (!inspected.json_valid) {
            jsonParseErrors.push({
                relative_path: inspected.relative_path,
                error: inspected.json_parse_error
            });
        }
    }

    const rawMissing = [];
    const rawAdded = [];
    const changed = [];
    const countMismatches = [];
    const verifiedFiles = [];

    const manifestKeys = [...manifestMap.keys()].sort((a, b) => a.localeCompare(b));
    const actualKeys = [...actualMap.keys()].sort((a, b) => a.localeCompare(b));

    for (const rel of manifestKeys) {
        if (!actualMap.has(rel)) {
            rawMissing.push(manifestMap.get(rel));
        }
    }

    for (const rel of actualKeys) {
        if (!manifestMap.has(rel)) {
            rawAdded.push(actualMap.get(rel));
        }
    }

    // Detect renames: a missing manifest file whose SHA-256 matches an added disk file's SHA-256.
    const renamed = [];
    const matchedMissing = new Set();
    const matchedAdded = new Set();

    for (const miss of rawMissing) {
        const match = rawAdded.find(
            add => !matchedAdded.has(add.relative_path) && add.sha256 === miss.sha256
        );
        if (match) {
            matchedMissing.add(miss.relative_path);
            matchedAdded.add(match.relative_path);
            renamed.push({
                from: miss.relative_path,
                to: match.relative_path,
                sha256: match.sha256,
                size_bytes: match.size_bytes
            });
        }
    }

    const missing = rawMissing
        .filter(item => !matchedMissing.has(item.relative_path))
        .map(item => ({
            relative_path: item.relative_path,
            expected_sha256: item.sha256,
            expected_size_bytes: item.size_bytes
        }));

    const added = rawAdded
        .filter(item => !matchedAdded.has(item.relative_path))
        .map(item => ({
            relative_path: item.relative_path,
            actual_sha256: item.sha256,
            actual_size_bytes: item.size_bytes,
            utf8_valid: item.utf8_valid,
            json_valid: item.json_valid
        }));

    for (const rel of manifestKeys) {
        const expected = manifestMap.get(rel);
        const actual = actualMap.get(rel);
        if (!actual) continue;

        const hashMatch = actual.sha256 === expected.sha256;
        const sizeMatch = actual.size_bytes === expected.size_bytes;
        if (!hashMatch || !sizeMatch) {
            changed.push({
                relative_path: rel,
                expected_sha256: expected.sha256,
                actual_sha256: actual.sha256,
                expected_size_bytes: expected.size_bytes,
                actual_size_bytes: actual.size_bytes
            });
        }

        let countOk = true;
        if (actual.utf8_valid && actual.json_valid) {
            const recordMismatch =
                typeof expected.record_count === 'number' && actual.record_count !== expected.record_count;
            const nestedMismatch =
                typeof expected.nested_question_count === 'number' &&
                actual.nested_question_count !== expected.nested_question_count;
            const typeMismatch =
                typeof expected.top_level_type === 'string' && actual.top_level_type !== expected.top_level_type;

            if (recordMismatch || nestedMismatch || typeMismatch) {
                countOk = false;
                countMismatches.push({
                    relative_path: rel,
                    expected_top_level_type: expected.top_level_type ?? null,
                    actual_top_level_type: actual.top_level_type,
                    expected_record_count: expected.record_count ?? null,
                    actual_record_count: actual.record_count,
                    expected_nested_question_count: expected.nested_question_count ?? null,
                    actual_nested_question_count: actual.nested_question_count ?? null
                });
            }
        } else {
            countOk = false;
        }

        verifiedFiles.push({
            relative_path: rel,
            size_bytes: actual.size_bytes,
            sha256: actual.sha256,
            top_level_type: actual.top_level_type,
            record_count: actual.record_count,
            nested_question_count: actual.nested_question_count ?? null,
            status: hashMatch && sizeMatch && actual.utf8_valid && actual.json_valid && countOk ? 'OK' : 'FAIL'
        });
    }

    const totalSizeBytes = discoveredFiles.reduce((sum, entry) => {
        const item = actualMap.get(entry.relative_path);
        return sum + (item ? item.size_bytes : 0);
    }, 0);

    const passed =
        missing.length === 0 &&
        changed.length === 0 &&
        added.length === 0 &&
        renamed.length === 0 &&
        encodingErrors.length === 0 &&
        jsonParseErrors.length === 0 &&
        countMismatches.length === 0 &&
        symlinkErrors.length === 0;

    return {
        status: passed ? 'PASS' : 'FAIL',
        passed,
        verified_at_utc: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
        source_root: rootDir,
        manifest_path: resolvedManifestPath,
        manifest_source_commit: manifest.source_commit || null,
        summary: {
            expected_files: manifestMap.size,
            discovered_files: discoveredFiles.length,
            verified_ok_files: verifiedFiles.filter(f => f.status === 'OK').length,
            total_size_bytes: totalSizeBytes,
            expected_total_size_bytes: typeof manifest.total_size_bytes === 'number' ? manifest.total_size_bytes : null,
            missing: missing.length,
            changed: changed.length,
            added: added.length,
            renamed: renamed.length,
            encoding_errors: encodingErrors.length,
            json_parse_errors: jsonParseErrors.length,
            count_mismatches: countMismatches.length,
            symlink_errors: symlinkErrors.length
        },
        missing,
        changed,
        added,
        renamed,
        encoding_errors: encodingErrors,
        json_parse_errors: jsonParseErrors,
        count_mismatches: countMismatches,
        symlink_errors: symlinkErrors,
        files: verifiedFiles
    };
}

function renderMarkdownReport(report) {
    const lines = [];
    lines.push('# Milestone M1 — Golden Data Verification Report');
    lines.push('');
    lines.push(`- **Status**: **${report.status}**`);
    lines.push(`- **Verified At (UTC)**: \`${report.verified_at_utc}\``);
    lines.push(`- **Source Root**: \`${report.source_root}\``);
    lines.push(`- **Manifest**: \`${report.manifest_path}\``);
    if (report.manifest_source_commit) {
        lines.push(`- **Baseline Commit (Manifest)**: \`${report.manifest_source_commit}\``);
    }
    lines.push('');
    lines.push('## Verification Summary');
    lines.push('');
    lines.push('| Metric | Value |');
    lines.push('| --- | ---: |');
    lines.push(`| Expected Manifest Files | ${report.summary.expected_files} |`);
    lines.push(`| Discovered Source JSON Files | ${report.summary.discovered_files} |`);
    lines.push(`| Verified OK Files | ${report.summary.verified_ok_files} |`);
    lines.push(`| Total Discovered Size (bytes) | ${report.summary.total_size_bytes} |`);
    lines.push(`| Missing Files | ${report.summary.missing} |`);
    lines.push(`| Changed Files (SHA-256 / Size) | ${report.summary.changed} |`);
    lines.push(`| Added Files | ${report.summary.added} |`);
    lines.push(`| Renamed Files | ${report.summary.renamed} |`);
    lines.push(`| UTF-8 Encoding Errors | ${report.summary.encoding_errors} |`);
    lines.push(`| JSON Parse Errors | ${report.summary.json_parse_errors} |`);
    lines.push(`| Record Count / Type Mismatches | ${report.summary.count_mismatches} |`);
    lines.push(`| Disallowed Symlinks | ${report.summary.symlink_errors} |`);
    lines.push('');

    if (!report.passed) {
        lines.push('## Discrepancies Detected');
        lines.push('');
        const sections = [
            ['Missing Files', report.missing, item => `- \`${item.relative_path}\` (expected SHA-256: \`${item.expected_sha256}\`, size: ${item.expected_size_bytes} bytes)`],
            ['Changed Files', report.changed, item => `- \`${item.relative_path}\` (expected \`${item.expected_sha256}\` [${item.expected_size_bytes}B], actual \`${item.actual_sha256}\` [${item.actual_size_bytes}B])`],
            ['Added Files', report.added, item => `- \`${item.relative_path}\` (SHA-256: \`${item.actual_sha256}\`, size: ${item.actual_size_bytes} bytes)`],
            ['Renamed Files', report.renamed, item => `- \`${item.from}\` -> \`${item.to}\` (SHA-256: \`${item.sha256}\`, size: ${item.size_bytes} bytes)`],
            ['UTF-8 Encoding Errors', report.encoding_errors, item => `- \`${item.relative_path}\`: ${item.error}`],
            ['JSON Parse Errors', report.json_parse_errors, item => `- \`${item.relative_path}\`: ${item.error}`],
            ['Record Count / Type Mismatches', report.count_mismatches, item => `- \`${item.relative_path}\`: expected count=${item.expected_record_count} (nested=${item.expected_nested_question_count}, type=${item.expected_top_level_type}), actual count=${item.actual_record_count} (nested=${item.actual_nested_question_count}, type=${item.actual_top_level_type})`],
            ['Disallowed Symlinks', report.symlink_errors, item => `- \`${item.relative_path}\`: ${item.error}`]
        ];
        for (const [title, items, fmt] of sections) {
            if (items.length > 0) {
                lines.push(`### ${title} (${items.length})`);
                lines.push('');
                for (const item of items) {
                    lines.push(fmt(item));
                }
                lines.push('');
            }
        }
    }

    lines.push('## Per-File Integrity Table');
    lines.push('');
    lines.push('| # | File | Status | Size (B) | Type | Records | Nested Qs | SHA-256 (prefix) |');
    lines.push('| ---: | --- | :---: | ---: | --- | ---: | ---: | --- |');
    report.files.forEach((f, idx) => {
        const nested = f.nested_question_count === null ? '-' : String(f.nested_question_count);
        const count = f.record_count === null ? '-' : String(f.record_count);
        const type = f.top_level_type || '-';
        lines.push(`| ${idx + 1} | \`${f.relative_path}\` | ${f.status} | ${f.size_bytes} | ${type} | ${count} | ${nested} | \`${f.sha256.slice(0, 16)}\` |`);
    });
    lines.push('');
    return lines.join('\n');
}

function formatHumanSummary(report) {
    const s = report.summary;
    const lines = [
        `GOLDEN DATA VERIFICATION: ${report.status}`,
        `  Root:      ${report.source_root}`,
        `  Manifest:  ${report.manifest_path}`,
        `  Files:     ${s.verified_ok_files}/${s.expected_files} verified OK (discovered=${s.discovered_files}, size=${s.total_size_bytes} bytes)`,
        `  Issues:    missing=${s.missing}, changed=${s.changed}, added=${s.added}, renamed=${s.renamed}, encoding=${s.encoding_errors}, json_parse=${s.json_parse_errors}, count=${s.count_mismatches}, symlinks=${s.symlink_errors}`
    ];

    if (!report.passed) {
        if (report.missing.length) lines.push(`  [missing]    ${report.missing.map(x => x.relative_path).join(', ')}`);
        if (report.changed.length) lines.push(`  [changed]    ${report.changed.map(x => x.relative_path).join(', ')}`);
        if (report.added.length) lines.push(`  [added]      ${report.added.map(x => x.relative_path).join(', ')}`);
        if (report.renamed.length) lines.push(`  [renamed]    ${report.renamed.map(x => `${x.from} -> ${x.to}`).join(', ')}`);
        if (report.encoding_errors.length) lines.push(`  [encoding]   ${report.encoding_errors.map(x => `${x.relative_path}: ${x.error}`).join('; ')}`);
        if (report.json_parse_errors.length) lines.push(`  [json_parse] ${report.json_parse_errors.map(x => `${x.relative_path}: ${x.error}`).join('; ')}`);
        if (report.count_mismatches.length) lines.push(`  [count]      ${report.count_mismatches.map(x => x.relative_path).join(', ')}`);
        if (report.symlink_errors.length) lines.push(`  [symlinks]   ${report.symlink_errors.map(x => x.relative_path).join(', ')}`);
    }

    return lines.join('\n');
}

function main() {
    let parsed;
    try {
        parsed = parseArgs({
            options: {
                root: { type: 'string' },
                manifest: { type: 'string' },
                json: { type: 'boolean', default: false },
                'markdown-out': { type: 'string' },
                help: { type: 'boolean', short: 'h', default: false }
            },
            strict: true
        });
    } catch (err) {
        console.error(`ERROR: ${err.message}`);
        process.exit(1);
    }

    if (parsed.values.help) {
        console.log('Usage: node tests/verify-golden-data.cjs [--root <dir>] [--manifest <file>] [--json] [--markdown-out <file>]');
        process.exit(0);
    }

    let report;
    try {
        report = verifyGoldenData({
            root: parsed.values.root,
            manifest: parsed.values.manifest
        });
    } catch (err) {
        console.error(`ERROR: ${err.message}`);
        process.exit(1);
    }

    if (parsed.values['markdown-out']) {
        const mdPath = path.resolve(parsed.values['markdown-out']);
        fs.mkdirSync(path.dirname(mdPath), { recursive: true });
        fs.writeFileSync(mdPath, renderMarkdownReport(report), 'utf8');
    }

    if (parsed.values.json) {
        console.log(JSON.stringify(report, null, 2));
    } else {
        console.log(formatHumanSummary(report));
    }

    process.exit(report.passed ? 0 : 1);
}

if (require.main === module) {
    main();
}

module.exports = {
    verifyGoldenData,
    renderMarkdownReport,
    analyzeParsedJson,
    discoverJsonFiles
};
