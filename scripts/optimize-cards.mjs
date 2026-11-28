#!/usr/bin/env node
/**
 * Пережимает арт метафорических карт из PNG в WebP (без изменения размеров).
 *
 * Карты показываются в карточке шириной ~360 px, а исходники — 736 px по ширине,
 * то есть двухкратный запас для Retina уже есть. PNG на 700–1500 КБ при этом
 * весит в 10–20 раз больше, чем нужно: в APK они занимали 16 МБ.
 *
 * Запуск: npm run images:optimize
 * Скрипт идемпотентен: если PNG в папке не осталось, он просто ничего не делает.
 */
import { readdir, stat, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'src/assets/cards');
const QUALITY = 82;

const kb = (bytes) => `${Math.round(bytes / 1024)} КБ`;

const pngs = (await readdir(dir)).filter((name) => name.toLowerCase().endsWith('.png'));
if (pngs.length === 0) {
  console.log('PNG не найдено — карты уже оптимизированы.');
  process.exit(0);
}

let before = 0;
let after = 0;

for (const name of pngs) {
  const source = join(dir, name);
  const target = join(dir, name.replace(/\.png$/i, '.webp'));
  const sourceSize = (await stat(source)).size;
  await sharp(source).webp({ quality: QUALITY, effort: 6 }).toFile(target);
  const targetSize = (await stat(target)).size;
  before += sourceSize;
  after += targetSize;
  await unlink(source);
  console.log(`${name.replace(/\.png$/i, '')}: ${kb(sourceSize)} → ${kb(targetSize)}`);
}

const saved = Math.round((1 - after / before) * 100);
console.log(`\nИтого: ${kb(before)} → ${kb(after)} (−${saved}%). Не забудьте обновить импорты в data/cards.ts на .webp`);
