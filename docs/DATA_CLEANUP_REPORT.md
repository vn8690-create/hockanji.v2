# Data cleanup report

Date: 2026-12-09
Repository: `vn8690-create/hockanji.v2`
Base: `main@6e40bcc6c58dc4d3e1cfa2ae72b611e6df5671cf`
Branch: `fix/data-dedup-20261209`

## Scope

Cleaned the five JLPT Kanji files and the five JLPT grammar files. Checked the four external vocabulary JSON banks and the 49-entry `N3_MOJI_BANK` embedded in `script.js` for duplicates. Vocabulary banks had no duplicate `word + reading` keys; the N3 bank had no duplicate `word + reading` keys. Cross-level vocabulary overlaps were intentionally retained because a word may legitimately appear at more than one JLPT level.

## Changes

| Dataset | Before | After | Duplicate records merged |
|---|---:|---:|---:|
| N1 Kanji | 200 | 134 | 66 |
| N2 Kanji | 262 | 210 | 52 |
| N3 Kanji | 373 | 367 | 6 |
| N4 Kanji | 186 | 186 | 0 |
| N5 Kanji | 99 | 99 | 0 |
| N1 Grammar | 15 | 15 | 0 |
| N2 Grammar | 125 | 123 | 2 |
| N3 Grammar | 116 | 114 | 2 |
| N4 Grammar | 63 | 63 | 0 |
| N5 Grammar | 60 | 60 | 0 |
| **Total** | **1,499** | **1,371** | **128** |

Kanji records were grouped by the actual character within each JLPT level. Duplicate records were merged into the first occurrence; unique Onyomi/Kunyomi readings and example phrases were retained. The most informative existing meaning string was retained. Within the PR scope (`n1.json`, `n2.json`, `n3.json`), all literal `None` values in the Onyomi/Kunyomi fields were converted to empty strings (`n1.json`: 84, `n2.json`: 77, `n3.json`: 85 before dedup → 164 fields across deduplicated N1–N3 records). `n4.json` was intentionally left unchanged to preserve the N4 baseline and still retains 32 literal `None` values in `kunyomi`, which are filtered cleanly at runtime by `KanjiAdapter` without losing any valid data.

Grammar records were grouped by normalized pattern name. The most informative existing meaning and explanation were retained, and distinct Japanese examples were combined. No new Japanese readings, meanings, examples, or answers were invented.

## Validation performed

- Parsed all 10 Kanji and Grammar JSON files successfully.
- Re-scanned N1–N5 Kanji and Grammar: zero duplicate keys remain within each level.
- Re-scanned N1–N3 Kanji (`n1.json`, `n2.json`, `n3.json`): zero literal `None` readings remain.
- Verified N4 Kanji (`n4.json`): preserved byte-for-byte from baseline; 32 literal `None` values remain in `kunyomi` and are filtered cleanly at runtime by `KanjiAdapter` (N5 `n5.json` has 0 literal `None` values).
- Checked N1, N2, N4, N5 vocabulary JSON banks: zero duplicate `word + reading` keys.
- Checked the 49-entry `N3_MOJI_BANK`: zero duplicate `word + reading` keys.
- Preserved the existing JSON record shapes and field names.

## Not yet run

This edit was made through the GitHub repository API, not in a local Node.js checkout. Therefore the npm test suite and browser smoke tests have **not** been executed here. In particular, run `npm run test:golden-self`, `npm run test:vocab`, `npm run test:m2-1`, `npm run test:n1-state`, and `npm run test:jlpt-mocks` in the Antigravity workspace before merging.

The golden-data verifier uses an external Windows manifest at `D:\\AI-Development\\reports\\JLPT_M2\\GOLDEN_DATA_MANIFEST_V2.json`; its hashes and record counts will naturally report the intentionally changed data files until that baseline is reviewed and regenerated. Do not treat that expected baseline drift as a reason to restore duplicate records.

## Files changed

- `n1.json`
- `n2.json`
- `n3.json`
- `n2_grammar.json`
- `n3_grammar.json`
- `docs/DATA_CLEANUP_REPORT.md`

No application code, mock exam data, reading data, or main-branch files were changed. The original data remains recoverable from the base commit and Git history.
