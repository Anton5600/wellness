/**
 * Выбор масла на день с учётом вчерашнего опыта.
 *
 * Зачем: движок детерминирован — одинаковая эмоция даёт одинаковый шорт-лист, поэтому
 * «спокойно» три дня подряд честно возвращало одно и то же масло. Это выглядит как
 * поломка, хотя правила работают. Здесь два понятных исключения:
 *
 *  1. Если вчерашний отзыв — «помогло», масло закрепляем: привычный ритуал полезнее
 *     новизны.
 *  2. Иначе, если первое масло списка совпадает со вчерашним, берём следующее по
 *     значимости для этой же эмоции. Эмоция та же, а рекомендация живая.
 *
 * Функция чистая: кандидаты и вчерашний контекст приходят снаружи.
 */

export interface DailyOilCandidate {
  id: string;
  name: string;
}

export interface DailyPickContext {
  /** id масла, рекомендованного вчера. */
  yesterdayOilId?: string;
  /** Вчерашний вечерний отзыв. «better» — закрепляем масло. */
  yesterdayFeedback?: 'better' | 'same' | 'worse';
  /** Сколько дней подряд повторяется одно и то же масло (для ротации по кругу). */
  repeatCount?: number;
}

/**
 * Возвращает выбранное масло или `null`, если кандидатов нет.
 * Порядок кандидатов — по значимости для эмоции (главное первым).
 */
export const pickDailyOil = <T extends DailyOilCandidate>(
  candidates: readonly T[],
  context: DailyPickContext = {},
): T | null => {
  if (candidates.length === 0) return null;

  const { yesterdayOilId, yesterdayFeedback, repeatCount = 1 } = context;

  if (yesterdayFeedback === 'better' && yesterdayOilId) {
    const kept = candidates.find((candidate) => candidate.id === yesterdayOilId);
    if (kept) return kept;
  }

  const [first] = candidates;
  if (yesterdayOilId && first.id === yesterdayOilId && candidates.length > 1) {
    const step = Math.max(1, Math.min(repeatCount, candidates.length - 1));
    return candidates[step % candidates.length];
  }

  return first;
};
