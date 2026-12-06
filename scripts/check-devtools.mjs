#!/usr/bin/env node
/**
 * Проверяет, попали ли dev-инструменты («Тест: день стрика», «машина времени», тестер моста)
 * в собранный бандл в `dist/assets`.
 *
 *   node scripts/check-devtools.mjs            # релизная проверка: инструментов быть не должно
 *   node scripts/check-devtools.mjs --expect   # проверка тестовой сборки: инструменты должны быть
 *
 * Строку ищем и в сыром виде, и в escaped-форме (`\u043c…`): esbuild может экранировать
 * не-ASCII в зависимости от charset.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = join(root, 'dist/assets');
const expectTools = process.argv.includes('--expect');

// «машина» — уникальный кусок заголовка dev-панели.
const word = 'машина';
const escaped = [...word]
  .map((char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`)
  .join('');

let files;
try {
  files = readdirSync(assetsDir).filter((name) => name.endsWith('.js'));
} catch {
  console.error(`Нет каталога ${assetsDir} — сначала выполните сборку.`);
  process.exit(2);
}

const hits = files.filter((name) => {
  const source = readFileSync(join(assetsDir, name), 'utf8');
  return source.includes(word) || source.includes(escaped);
});

const found = hits.length > 0;
if (expectTools) {
  console.log(found ? `OK: инструменты на месте (${hits.join(', ')})` : 'ОШИБКА: тестовая сборка без инструментов');
  process.exit(found ? 0 : 1);
}
console.log(found ? `ОШИБКА: dev-инструменты попали в релизный бандл (${hits.join(', ')})` : 'OK: в релизном бандле инструментов нет');
process.exit(found ? 1 : 0);
