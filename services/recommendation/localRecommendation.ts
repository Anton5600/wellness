/**
 * Локальная рекомендация — тот же контур правил, что и на сервере, но целиком на устройстве.
 *
 * Зачем отдельный модуль: раньше офлайн-ветка была набором из трёх `if` и «Бергамота»
 * по умолчанию, поэтому без сети (или при недоступном сервере) любая эмоция, кроме
 * грусти/радости/страха, получала Бергамот. Здесь собирается настоящая цепочка:
 * текст → доминанта → шорт-лист → привязка «эмоция → масло» → ротация от вчерашнего дня.
 *
 * Функция чистая (кроме чтения базы масел), поэтому проверяется тестами без сети.
 */
import { EmotionKey, EmotionalGraphEntry, EveningFeedback, MixedEmotion, PlutchikVector } from '../../types';
import { findOilByName, OIL_DATABASE } from '../../data/oilDatabase';
import { oilsForEmotion } from '../../data/emotionOils';
import { emotionalReasonFor } from '../../data/oilReasons';
import { EMOTION_LABELS, buildFeedbackEntries, inferEmotionState } from './inference';
import { candidateShortlist } from './shortlist';
import { DailyPickContext, pickDailyOil } from './dailyPick';

/**
 * Тёплое напутствие по эмоции — чтобы офлайн-ответ отражал состояние, а не был
 * одним общим текстом на все случаи.
 */
export const INSIGHT_BY_EMOTION: Record<EmotionKey, string> = {
  joy: 'Хорошая энергия — редкий ресурс. Закрепи её маленьким действием, которое захочется повторить.',
  trust: 'Спокойствие — тоже результат. Сегодня можно не спешить: устойчивость важнее рывка.',
  fear: 'Тревога живёт в будущем. Одна минута дыхания возвращает туда, где у тебя есть опора.',
  surprise: 'Неожиданное сбивает ритм. Дай себе паузу, прежде чем решать, что с этим делать.',
  sadness: 'Грусть просит тишины, а не объяснений. Побудь с ней минуту — без попытки исправить.',
  disgust: 'Отвращение — сигнал о границе. Полезно понять, что именно оказалось «не твоим».',
  anger: 'Гнев показывает, где нарушена граница. Сначала выдох, потом уже разговор.',
  anticipation: 'Ожидание тянет вперёд. Назови один маленький шаг, который сделаешь сегодня.',
};

export interface LocalRecommendation {
  vector: PlutchikVector;
  dominant: EmotionKey;
  dyad?: MixedEmotion;
  aroma: string;
  aromaId: string;
  aromaReason: string;
  insight: string;
}

export interface LocalRecommendationInput {
  microInput: string;
  baseline: PlutchikVector;
  /** История, свежие записи первыми. Нужна для ротации и бана по отзывам. */
  recent?: Array<Partial<EmotionalGraphEntry> | null | undefined>;
  /** Час суток для хронотипа; по умолчанию — текущий. */
  hour?: number;
  /** Сегодняшняя дата `YYYY-MM-DD`, чтобы не считать сегодняшнюю запись «вчерашней». */
  today?: string;
}

const oilIdOf = (entry: Partial<EmotionalGraphEntry>): string | undefined =>
  entry.aromaId ?? findOilByName(entry.aroma ?? '')?.id;

/** Вчерашний выбор для ротации: id масла, отзыв и сколько дней подряд оно повторяется. */
export const pickContextFromHistory = (
  recent: Array<Partial<EmotionalGraphEntry> | null | undefined> = [],
  today?: string,
): DailyPickContext => {
  const past = recent.filter(
    (entry): entry is Partial<EmotionalGraphEntry> => Boolean(entry) && entry?.date !== today,
  );
  if (past.length === 0) return {};

  const yesterdayOilId = oilIdOf(past[0]);
  let repeatCount = 0;
  for (const entry of past) {
    if (oilIdOf(entry) !== yesterdayOilId) break;
    repeatCount += 1;
  }

  return {
    yesterdayOilId,
    yesterdayFeedback: past[0].eveningFeedback as EveningFeedback | undefined,
    repeatCount: Math.max(1, repeatCount),
  };
};

/**
 * Собирает рекомендацию по правилам: доминанта из текста, масло — сначала из привязки
 * «эмоция → масло», затем ротация от вчерашнего выбора (если не было отзыва «помогло»).
 */
export const buildLocalRecommendation = ({
  microInput,
  baseline,
  recent = [],
  hour = new Date().getHours(),
  today,
}: LocalRecommendationInput): LocalRecommendation => {
  const { vector, dominant, dyad } = inferEmotionState(microInput, baseline);

  const feedback = buildFeedbackEntries(recent);
  const shortlist = candidateShortlist({ vector, hour, feedback, dominant, dyad });

  const mapped = oilsForEmotion(dominant)
    .map((id) => shortlist.find((oil) => oil.id === id) ?? OIL_DATABASE.find((oil) => oil.id === id))
    .filter((oil): oil is NonNullable<typeof oil> => Boolean(oil));

  const candidates = mapped.length > 0 ? mapped : shortlist;
  const chosen = pickDailyOil(candidates, pickContextFromHistory(recent, today)) ?? candidates[0];

  if (!chosen) {
    throw new Error('Не удалось подобрать масло: шорт-лист пуст');
  }

  const reasonText = emotionalReasonFor(chosen.id);
  const aromaReason = reasonText
    ? `«${chosen.name}» — ${reasonText}.`
    : `«${chosen.name}» мягко поддерживает состояние «${EMOTION_LABELS[dominant].toLowerCase()}».`;

  return {
    vector,
    dominant,
    dyad,
    aroma: chosen.name,
    aromaId: chosen.id,
    aromaReason,
    insight: INSIGHT_BY_EMOTION[dominant],
  };
};
