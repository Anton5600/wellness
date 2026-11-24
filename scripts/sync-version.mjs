#!/usr/bin/env node
/**
 * Единый источник версии — package.json.
 *
 * Скрипт переносит version из package.json в нативные проекты:
 *   android/app/build.gradle        → versionName / versionCode
 *   ios/App/App.xcodeproj/*.pbxproj → MARKETING_VERSION / CURRENT_PROJECT_VERSION
 *
 * Использование:
 *   node scripts/sync-version.mjs              # применить
 *   node scripts/sync-version.mjs --dry-run    # только показать diff
 *   node scripts/sync-version.mjs --code=8     # задать versionCode вручную
 *
 * versionCode по умолчанию выводится из semver: major*10000 + minor*100 + patch
 * (2.0.0 → 20000). Он обязан только расти — сторы не принимают повтор или понижение.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkgPath = join(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const codeArg = args.find((a) => a.startsWith('--code='));
const explicitCode = codeArg ? Number(codeArg.split('=')[1]) : null;

const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(pkg.version);
if (!match) {
  console.error(`package.json version "${pkg.version}" — не semver x.y.z`);
  process.exit(1);
}
const [, major, minor, patch] = match.map(Number);

const versionCode = explicitCode ?? major * 10000 + minor * 100 + patch;
if (!Number.isInteger(versionCode) || versionCode <= 0 || versionCode > 2100000000) {
  console.error(`Некорректный versionCode: ${versionCode}`);
  process.exit(1);
}

const changes = [];

function patchFile(relPath, rules) {
  const path = join(root, relPath);
  if (!existsSync(path)) {
    console.warn(`· ${relPath} — нет файла, пропускаю (нативные проекты восстанавливаются через \`npx cap add android|ios\`)`);
    return;
  }
  const before = readFileSync(path, 'utf8');
  let after = before;
  for (const [pattern, replacement] of rules) {
    after = after.replace(pattern, replacement);
  }
  if (after === before) {
    console.log(`· ${relPath} — уже актуально`);
    return;
  }
  const linesBefore = before.split('\n');
  const linesAfter = after.split('\n');
  for (let i = 0; i < linesAfter.length; i += 1) {
    if (linesBefore[i] !== linesAfter[i]) {
      changes.push(`${relPath}:${i + 1}  - ${(linesBefore[i] ?? '').trim()}\n                     + ${linesAfter[i].trim()}`);
    }
  }
  if (!dryRun) writeFileSync(path, after, 'utf8');
}

patchFile('android/app/build.gradle', [
  [/versionCode\s+\d+/, `versionCode ${versionCode}`],
  [/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`],
]);

patchFile('ios/App/App.xcodeproj/project.pbxproj', [
  [/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${versionCode};`],
  [/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${pkg.version};`],
]);

console.log(`\nВерсия ${pkg.version} (versionCode ${versionCode})${dryRun ? ' — dry-run, файлы не изменены' : ''}`);
for (const change of changes) console.log(`  ${change}`);
