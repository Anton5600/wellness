import React from 'react';
import { AuraBlob, AuraScene } from '../services/entryAura';

/**
 * Мягкое пятно: цвет в центре, к 70 % растворяется в прозрачность — поэтому край
 * не читается и не нужен дорогой `filter: blur()`.
 */
const blobGradient = (blob: AuraBlob, hue: number): string => {
  const shade = `hsla(${Math.round(hue + blob.hueOffset)}, ${blob.saturation}%, ${blob.lightness}%, `;
  return `radial-gradient(circle at 50% 50%, ${shade}${blob.alpha}) 0%, ${shade}0) 70%)`;
};

/**
 * Анимированный фон «аура дня»: тёмная (или пастельная) подложка и три крупных пятна,
 * которые медленно дрейфуют и перекрёстно проявляются. Траектории и «дыхание» живут
 * в CSS (`index.html`), здесь — только цвета и геометрия конкретного дня.
 *
 * Слой декоративный: `aria-hidden` и `pointer-events-none`, на чтение с экрана не влияет.
 */
export const AuraBackdrop: React.FC<{ scene: AuraScene }> = ({ scene }) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute inset-0" style={{ background: scene.base }} />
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
