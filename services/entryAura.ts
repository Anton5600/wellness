/**
 * «Аура дня» для экрана «Утренний мост»: мягкая заливка, которая меняется каждый день,
 * но остаётся спокойной — высокая светлота, умеренная насыщенность.
 *
 * Цвет выводится детерминированно из даты (UTC-день), а не из случайности:
 *  - в один и тот же день фон всегда один и тот же (перезагрузка, другое устройство);
 *  - на следующий день — другой оттенок;
 *  - шаг по hue — «золотой угол» (137.5°), поэтому соседние дни далеко расходятся
 *    по спектру, а полный круг занимает ~2.6 года без повторов подряд.
 *
 * Функции чистые, без DOM: их удобно проверять тестами.
 */

/** Шаг по цветовому кругу: соседние дни не похожи, но распределение равномерное. */
const GOLDEN_ANGLE = 137.508;

const DAY_MS = 86_400_000;

export interface AuraPalette {
  /** Начало градиента (верх). */
  from: string;
  /** Конец градиента (низ). */
  to: string;
  /** Цвет мягкого свечения вокруг точки/круга. */
  glow: string;
}

export interface DailyAura {
  /** Дата `YYYY-MM-DD`, для которой посчитана аура. */
  date: string;
  /** Основной оттенок 0..360. */
  hue: number;
  light: AuraPalette;
  dark: AuraPalette;
}

const clampHue = (hue: number): number => ((hue % 360) + 360) % 360;

/** Номер дня от эпохи Unix — база для детерминированного оттенка. */
const dayNumber = (date: string): number => {
  const parsed = Date.parse(`${date}T00:00:00.000Z`);
  return Number.isNaN(parsed) ? 0 : Math.floor(parsed / DAY_MS);
};

/**
 * Палитра дня. Светлая тема — пастель (L 92–95 %), тёмная — глубокая и приглушённая
 * (L 10–14 %), чтобы текст оставался читаемым в обеих темах.
 */
export const getDailyAura = (date: string): DailyAura => {
  const day = dayNumber(date);
  const hue = clampHue(day * GOLDEN_ANGLE);
  // Второй оттенок для глубины градиента: тот же тон, но теплее/холоднее на 20–26°.
  const hueShift = 20 + (day % 7);

  return {
    date,
    hue,
    light: {
      from: `hsl(${round(hue)}, 46%, 95%)`,
      to: `hsl(${round(clampHue(hue + hueShift))}, 40%, 89%)`,
      glow: `hsla(${round(hue)}, 58%, 82%, 0.55)`,
    },
    dark: {
      from: `hsl(${round(hue)}, 24%, 14%)`,
      to: `hsl(${round(clampHue(hue + hueShift))}, 20%, 10%)`,
      glow: `hsla(${round(hue)}, 42%, 38%, 0.38)`,
    },
  };
};

const round = (value: number): number => Math.round(value * 10) / 10;

/** CSS-градиент на весь экран: диагональ сверху вниз, как мягкий рассвет. */
export const auraGradient = (aura: DailyAura, dark: boolean): string => {
  const palette = dark ? aura.dark : aura.light;
  return `linear-gradient(165deg, ${palette.from} 0%, ${palette.to} 100%)`;
};
