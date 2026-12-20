import React from 'react';
import { AuraBlob, AuraScene } from '../services/entryAura';

/**
 * Мягкое пятно: цвет в центре, к 70 % растворяется в прозрачность — поэтому край
 * не читается и не нужен дорогой `filter: blur()`.
 */
const blobGradient = (blob: AuraBlob, hue: number): string => {
  const shade = `hsla(${Math.round(hue + blob.hueOffset)}, ${blob.saturation}%, ${blob.lightness}%, `;
  // `closest-side` — эллипс градиента совпадает с пропорциями элемента; пятно
  // гарантированно гаснет (alpha 0) до границы border-radius, даже если элемент
  // вытянут по вертикали (портретный экран). Иначе обрезанный градиент даёт шов.
  return `radial-gradient(ellipse closest-side at 50% 50%, ${shade}${blob.alpha}) 0%, ${shade}0) 70%)`;
};

/**
 * Анимированный фон «аура дня»: три крупных пятна, которые медленно дрейфуют и
 * перекрёстно проявляются. Траектории и «дыхание» живут в CSS (`index.html`), здесь —
 * только цвета и геометрия конкретного дня.
 *
 * Подложку не рисуем: её красит внешний контейнер приложения (`--entry-aura`), иначе
 * несколько слоёв дают на стыке колонки видимую границу.
 *
 * Виньетка по краям (`mask-image`) гасит пятна до обрезки по границе экрана — резкой
 * кромки не возникает, а по краям получается мягкое затемнение, как в плеере.
 *
 * Слой декоративный: `aria-hidden` и `pointer-events-none`, на чтение с экрана не влияет.
 */
export const AuraBackdrop: React.FC<{ scene: AuraScene }> = ({ scene }) => (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 overflow-hidden"
    style={{
      maskImage: 'radial-gradient(125% 100% at 50% 46%, #000 58%, transparent 100%)',
      WebkitMaskImage: 'radial-gradient(125% 100% at 50% 46%, #000 58%, transparent 100%)',
    }}
  >
    {scene.blobs.map((blob, index) => (
      <div
        key={`${blob.variant}-${index}`}
        className={`aura-blob aura-blob-${index}`}
        style={{
          width: `${blob.size}%`,
          height: `${blob.size}%`,
          left: `${blob.left}%`,
          top: `${blob.top}%`,
          background: blobGradient(blob, scene.hue),
          animationDelay: `${blob.delay}s`,
          animationDuration: `${blob.duration}s`,
        }}
      />
    ))}
  </div>
);

export default AuraBackdrop;
