import { describe, expect, it } from 'vitest';
import { auraGradient, getAuraScene, getDailyAura } from './entryAura';

const LIGHTNESS = /,\s*(\d+(?:\.\d+)?)%\)/;

const lightnessOf = (color: string): number => {
  const match = LIGHTNESS.exec(color);
  if (!match) throw new Error(`Не разобрал цвет: ${color}`);
  return Number(match[1]);
};

const hueOf = (color: string): number => Number(/hsl\((\d+(?:\.\d+)?)/.exec(color)![1]);

describe('getDailyAura', () => {
  it('детерминирована: та же дата — та же палитра', () => {
    expect(getDailyAura('2026-12-06')).toEqual(getDailyAura('2026-12-06'));
  });

  it('меняется от дня к дню: 30 подряд идущих дат дают 30 разных оттенков', () => {
    const start = Date.parse('2026-12-01T00:00:00.000Z');
    const gradients = new Set<string>();
    for (let i = 0; i < 30; i += 1) {
      const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
      gradients.add(getDailyAura(date).light.from);
    }
    expect(gradients.size).toBe(30);
  });

  it('соседние дни заметно расходятся по hue, а не на пару градусов', () => {
    const a = hueOf(getDailyAura('2026-12-06').light.from);
    const b = hueOf(getDailyAura('2026-12-07').light.from);
    const distance = Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    expect(distance).toBeGreaterThan(45);
  });

  it('светлая тема остаётся пастельной: светлота 88–97 %', () => {
    const start = Date.parse('2026-01-01T00:00:00.000Z');
    for (let i = 0; i < 40; i += 1) {
      const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
      const aura = getDailyAura(date);
      expect(lightnessOf(aura.light.from)).toBeGreaterThanOrEqual(88);
      expect(lightnessOf(aura.light.from)).toBeLessThanOrEqual(97);
      expect(lightnessOf(aura.light.to)).toBeGreaterThanOrEqual(88);
      expect(lightnessOf(aura.light.to)).toBeLessThanOrEqual(97);
    }
  });

  it('тёмная тема глубокая: светлота 8–18 %', () => {
    const aura = getDailyAura('2026-12-06');
    expect(lightnessOf(aura.dark.from)).toBeGreaterThanOrEqual(8);
    expect(lightnessOf(aura.dark.from)).toBeLessThanOrEqual(18);
    expect(lightnessOf(aura.dark.to)).toBeGreaterThanOrEqual(8);
    expect(lightnessOf(aura.dark.to)).toBeLessThanOrEqual(18);
  });

  it('hue всегда в диапазоне 0–360', () => {
    for (const date of ['2026-01-01', '2026-06-15', '2026-12-31', '2030-03-03']) {
      expect(getDailyAura(date).hue).toBeGreaterThanOrEqual(0);
      expect(getDailyAura(date).hue).toBeLessThan(360);
    }
  });

  it('некорректная дата не роняет расчёт', () => {
    expect(() => getDailyAura('не-дата')).not.toThrow();
  });
});

describe('getAuraScene', () => {
  it('детерминирована для одной даты', () => {
    expect(getAuraScene(getDailyAura('2026-12-06'), true)).toEqual(getAuraScene(getDailyAura('2026-12-06'), true));
  });

  it('даёт три пятна с разными оттенками', () => {
    const scene = getAuraScene(getDailyAura('2026-12-06'), true);
    expect(scene.blobs).toHaveLength(3);
    expect(new Set(scene.blobs.map((blob) => blob.hueOffset)).size).toBe(3);
  });

  it('пятна больше экрана и перекрывают его центр', () => {
    const scene = getAuraScene(getDailyAura('2026-12-06'), true);
    for (const blob of scene.blobs) {
      expect(blob.size).toBeGreaterThanOrEqual(100);
      expect(blob.size).toBeLessThanOrEqual(170);
      // центр пятна должен попадать в кадр
      const centerX = blob.left + blob.size / 2;
      const centerY = blob.top + blob.size / 2;
      expect(centerX).toBeGreaterThan(0);
      expect(centerX).toBeLessThan(100);
      expect(centerY).toBeGreaterThan(0);
      expect(centerY).toBeLessThan(100);
    }
  });

  it('непрозрачность в допустимых пределах и убывает от первого пятна к третьему', () => {
    const scene = getAuraScene(getDailyAura('2026-12-06'), true);
    const alphas = scene.blobs.map((blob) => blob.alpha);
    for (const alpha of alphas) {
      expect(alpha).toBeGreaterThan(0);
      expect(alpha).toBeLessThan(1);
    }
    expect(alphas[0]).toBeGreaterThan(alphas[2]);
  });

  it('тёмная тема — тёмная подложка, светлая — пастельный градиент', () => {
    const aura = getDailyAura('2026-12-06');
    expect(getAuraScene(aura, true).base).toContain('radial-gradient');
    expect(getAuraScene(aura, false).base).toContain('linear-gradient');
  });

  it('форма дня отличается от соседней', () => {
    const a = getAuraScene(getDailyAura('2026-12-06'), true).blobs.map((b) => `${b.size}:${b.left}:${b.top}`);
    const b = getAuraScene(getDailyAura('2026-12-07'), true).blobs.map((b) => `${b.size}:${b.left}:${b.top}`);
    expect(a).not.toEqual(b);
  });
});

describe('auraGradient', () => {
  it('возвращает линейный градиент для выбранной темы', () => {
    const aura = getDailyAura('2026-12-06');
    expect(auraGradient(aura, false)).toContain('linear-gradient');
    expect(auraGradient(aura, false)).toContain(aura.light.from);
    expect(auraGradient(aura, true)).toContain(aura.dark.from);
  });
});
