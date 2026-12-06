/**
 * «Аура дня» для экрана «Утренний мост».
 *
 * Два слоя:
 *  1. `getDailyAura` — базовая мягкая палитра, своя на каждую дату (детерминированно
 *     от UTC-дня). Используется как фон колонки и как подложка под пятна.
 *  2. `getAuraScene` — сцена для анимированного фона: несколько крупных цветовых пятен,
 *     которые медленно двигаются и перекрёстно проявляются. Цвета и геометрия выводятся
 *     из той же даты, поэтому «картинка дня» стабильна, а движение — бесконечное.
 *
 * Функции чистые, без DOM: проверяются тестами.
 */

/** Шаг по цветовому кругу: соседние дни не похожи, распределение равномерное. */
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

/** Одно цветовое пятно: цвет задаётся относительно оттенка дня. */
export interface AuraBlob {
  /** Сдвиг оттенка относительно дня, градусы. */
  hueOffset: number;
  /** Насыщенность, %. */
  saturation: number;
  /** Светлота, %. */
  lightness: number;
  /** Непрозрачность в пике «дыхания». */
  alpha: number;
  /** Размер в % от ширины экрана (пятно больше экрана, чтобы край не читался). */
  size: number;
  /** Левый край пятна, % от ширины родителя. */
  left: number;
  /** Верхний край пятна, % от высоты родителя. */
  top: number;
  /** Длительность дрейфа, с. */
  duration: number;
  /** Задержка анимации (отрицательная — чтобы пятна не стартовали синхронно). */
  delay: number;
  /** Вариант траектории из CSS (`aura-drift-a|b|c`). */
  variant: 'a' | 'b' | 'c';
}

export interface AuraScene {
  /** Базовая подложка: почти чёрная в тёмной теме, пастельная — в светлой. */
  base: string;
  hue: number;
  blobs: AuraBlob[];
}

const clampHue = (hue: number): number => ((hue % 360) + 360) % 360;

const round = (value: number): number => Math.round(value * 10) / 10;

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

/** CSS-градиент на весь экран: диагональ сверху вниз, как мягкий рассвет. */
export const auraGradient = (aura: DailyAura, dark: boolean): string => {
  const palette = dark ? aura.dark : aura.light;
  return `linear-gradient(165deg, ${palette.from} 0%, ${palette.to} 100%)`;
};

/** Детерминированный «шум» 0..1 из двух чисел — чтобы форма дня отличалась от соседних. */
const wobble = (a: number, b: number): number => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Сцена анимированного фона: тёмная тема повторяет настроение «Яндекс.Музыки» —
 * почти чёрная подложка и три крупных насыщенных пятна; светлая — те же пятна,
 * но пастельные и полупрозрачные, чтобы текст оставался читаемым.
 */
export const getAuraScene = (aura: DailyAura, dark: boolean): AuraScene => {
  const day = dayNumber(aura.date);
  const base = dark
    ? `radial-gradient(120% 92% at 50% 34%, hsl(${round(aura.hue)}, 52%, 22%) 0%, hsl(${round(aura.hue)}, 42%, 11%) 46%, #04040a 76%)`
    : `linear-gradient(165deg, ${aura.light.from} 0%, ${aura.light.to} 100%)`;

  const spec = dark
    ? { saturation: 78, lightness: 48, alpha: 0.7, sizeMin: 110, sizeMax: 150 }
    : { saturation: 64, lightness: 76, alpha: 0.45, sizeMin: 120, sizeMax: 165 };

  const offsets = [0, 42, -48];
  const variants: Array<'a' | 'b' | 'c'> = ['a', 'b', 'c'];

  const blobs: AuraBlob[] = offsets.map((hueOffset, index) => {
    const spread = wobble(day + index, index + 1);
    const size = round(spec.sizeMin + spread * (spec.sizeMax - spec.sizeMin));
    // Пятно позиционируется левым верхним углом, поэтому центр переводим в угол.
    const centerX = 50 + (spread - 0.5) * 40;
    const centerY = 46 + (wobble(day, index + 7) - 0.5) * 30;

    return {
      hueOffset,
      saturation: spec.saturation,
      lightness: round(spec.lightness + (index - 1) * 4),
      alpha: round(spec.alpha - index * 0.07),
      size,
      left: round(centerX - size / 2),
      top: round(centerY - size / 2),
      // Цикл перетекания — 20 с, как просили. Задержки рассинхронивают пятна,
      // чтобы картинка не «пульсировала» одним ритмом.
      duration: 20,
      delay: -index * 6.5,
      variant: variants[index],
    };
  });

  return { base, hue: round(aura.hue), blobs };
};
