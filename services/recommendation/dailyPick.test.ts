import { describe, expect, it } from 'vitest';
import { pickDailyOil } from './dailyPick';

const oils = [
  { id: 'marjoram', name: 'Майоран' },
  { id: 'lavender', name: 'Лавр' },
  { id: 'myrrh', name: 'Мирра' },
];

describe('pickDailyOil', () => {
  it('без контекста берёт первое масло — главное для эмоции', () => {
    expect(pickDailyOil(oils, {})?.id).toBe('marjoram');
  });

  it('возвращает null, если кандидатов нет', () => {
    expect(pickDailyOil([], {})).toBeNull();
  });

  it('закрепляет вчерашнее масло, если отзыв «помогло»', () => {
    const picked = pickDailyOil(oils, {
      yesterdayOilId: 'lavender',
      yesterdayFeedback: 'better',
    });
    expect(picked?.id).toBe('lavender');
  });

  it('ротирует на следующее, если вчера было то же масло', () => {
    const picked = pickDailyOil(oils, { yesterdayOilId: 'marjoram' });
    expect(picked?.id).toBe('lavender');
  });

  it('учитывает длину серии повторов', () => {
    const picked = pickDailyOil(oils, { yesterdayOilId: 'marjoram', repeatCount: 2 });
    expect(picked?.id).toBe('myrrh');
  });

  it('не ротирует, если вчерашнее масло не первое в списке', () => {
    const picked = pickDailyOil(oils, { yesterdayOilId: 'myrrh' });
    expect(picked?.id).toBe('marjoram');
  });

  it('игнорирует «помогло» для масла, которого нет в кандидатах', () => {
    const picked = pickDailyOil(oils, {
      yesterdayOilId: 'cardamom',
      yesterdayFeedback: 'better',
    });
    expect(picked?.id).toBe('marjoram');
  });
});
