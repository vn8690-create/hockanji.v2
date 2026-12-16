#!/usr/bin/env node
/**
 * KANJI QUEST — Android Capacitor Web Bundle Staging Script
 * Copies ONLY verified production web assets + 49 JSON data files into `tmp/android-app/www`
 * (excluding docs/, tests/, scripts/, supabase/, screenshots, and package*.json)
 * and generates Capacitor 6 project metadata inside `tmp/android-app/` so ZERO extra .json files
 * are ever added to the 49-file Golden Data tree.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_ROOT = path.join(ROOT, 'tmp', 'android-app');
const WWW_DIR = path.join(OUT_ROOT, 'www');

const STATIC_FILES = [
  'index.html',
  'manifest.webmanifest',
  'sw.js'
];

const STATIC_DIRS = [
  'assets',
  'css',
  'src',
  'reading'
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      copyRecursive(path.join(src, entry.name), path.join(dest, entry.name));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function countFiles(dir) {
  let count = 0;
  let bytes = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const sub = countFiles(p);
      count += sub.count;
      bytes += sub.bytes;
    } else {
      count++;
      bytes += fs.statSync(p).size;
    }
  }
  return { count, bytes };
}

function main() {
  fs.rmSync(OUT_ROOT, { recursive: true, force: true });
  fs.mkdirSync(WWW_DIR, { recursive: true });

  // 1. Copy core web files
  for (const rel of STATIC_FILES) {
    const src = path.join(ROOT, rel);
    if (!fs.existsSync(src)) throw new Error(`Missing required file: ${rel}`);
    copyRecursive(src, path.join(WWW_DIR, rel));
  }

  // 2. Copy production directories
  for (const dir of STATIC_DIRS) {
    const src = path.join(ROOT, dir);
    if (!fs.existsSync(src)) throw new Error(`Missing required directory: ${dir}`);
    copyRecursive(src, path.join(WWW_DIR, dir));
  }

  // 3. Copy all root verified data .json files (excluding package.json & package-lock.json)
  let rootJsonCount = 0;
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith('.json')) continue;
    if (entry.name === 'package.json' || entry.name === 'package-lock.json') continue;
    fs.copyFileSync(path.join(ROOT, entry.name), path.join(WWW_DIR, entry.name));
    rootJsonCount++;
  }

  // Verify reading/*.json count + rootJsonCount === 49
  const readingJsons = fs.readdirSync(path.join(WWW_DIR, 'reading')).filter(f => f.endsWith('.json')).length;
  const totalDataJsons = rootJsonCount + readingJsons;
  if (totalDataJsons !== 49) {
    throw new Error(`Expected 49 verified data JSON files in Android www bundle, got ${totalDataJsons}`);
  }

  // 4. Generate isolated Capacitor 6 package.json & capacitor.config.json inside tmp/android-app/
  const capPkg = {
    name: 'kanji-quest-android',
    version: '1.0.0',
    private: true,
    description: 'KANJI QUEST – 日本語冒険 Android Capacitor wrapper',
    dependencies: {
      '@capacitor/core': '^6.2.0',
      '@capacitor/android': '^6.2.0'
    },
    devDependencies: {
      '@capacitor/cli': '^6.2.0'
    }
  };

  const capConfig = {
    appId: 'io.github.vn8690.kanjiquest',
    appName: 'KANJI QUEST',
    webDir: 'www',
    server: {
      androidScheme: 'https'
    },
    android: {
      allowMixedContent: false,
      backgroundColor: '#1E3254',
      webContentsDebuggingEnabled: false
    }
  };

  fs.writeFileSync(path.join(OUT_ROOT, 'package.json'), JSON.stringify(capPkg, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT_ROOT, 'capacitor.config.json'), JSON.stringify(capConfig, null, 2) + '\n');

  const stats = countFiles(WWW_DIR);
  console.log(`✅ Staged Android www bundle at tmp/android-app/www`);
  console.log(`   - Total files: ${stats.count} (${totalDataJsons}/49 verified JSONs)`);
  console.log(`   - Bundle size: ${(stats.bytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`   - Capacitor appId: ${capConfig.appId} (${capConfig.appName})`);
}

main();
