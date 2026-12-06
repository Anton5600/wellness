#!/usr/bin/env node
/**
 * Прод-сборка с включёнными dev-инструментами: «день стрика», «машина времени», тестер моста.
 *
 * Зачем: обычный `npm run build` — это `mode=production`, где `import.meta.env.DEV === false`,
 * поэтому панели «Тест: …» в бандл не попадают. А ждать 30 дней ради проверки разблокировок
 * невозможно. Этот скрипт собирает минифицированный, быстрый бандл (как релизный), но с
 * выставленным флагом VITE_DEV_TOOLS=true.
 *
 * ⚠ Такую сборку нельзя распространять: пользователь смог бы накрутить себе разблокировки.
 * Обычный `npm run build` флаг не выставляет — в релиз инструменты не попадают.
 */
import { spawnSync } from 'node:child_process';

const result = spawnSync('npm', ['run', 'build'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, VITE_DEV_TOOLS: 'true' },
});

process.exit(result.status ?? 1);
