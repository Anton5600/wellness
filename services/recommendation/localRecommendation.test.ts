import { describe, expect, it } from 'vitest';
import { buildLocalRecommendation, pickContextFromHistory } from './localRecommendation';
import { DEFAULT_PLUTCHIK } from './inference';

const baseline = DEFAULT_PLUTCHIK;
const today = '2026-12-13';

const run = (microInput: string, recent: Parameters<typeof buildLocalRecommendation>[0]['recent'] = []) =>
  buildLocalRecommendation({ microInput, baseline, recent, hour: 10, today });

describe('buildLocalRecommendation — офлайн-рекомендация', () => {
  it('«спокойно и уверенно» → Майоран, а не Бергамот', () => {
    const rec = run('спокойно и уверенно');
    expect(rec.dominant).toBe('trust');
    expect(rec.aromaId).toBe('marjoram');
    expect(rec.aroma).not.toBe('Бергамот');
  });

  it('тревога ведёт к можжевельнику, а не к дефолтному маслу', () => {
    const rec = run('мне очень тревожно и страшно');
    expect(rec.dominant).toBe('fear');
    expect(rec.aromaId).toBe('juniper_berry');
  });

  it('усталость и грусть ведут к сандалу', () => {
    const rec = run('я устала и мне грустно');
    expect(rec.dominant).toBe('sadness');
    expect(rec.aromaId).toBe('sandalwood');
  });

  it('неопознанный текст даёт масло ожидания, а не Бергамот', () => {
    const rec = run('не понимаю, что чувствую');
    expect(rec.dominant).toBe('anticipation');
    expect(rec.aromaId).toBe('clary_sage');
  });

  it('объяснение начинается с названия выбранного масла', () => {
    const rec = run('спокойно и уверенно');
    expect(rec.aromaReason).toContain(rec.aroma);
    expect(rec.aromaReason.length).toBeGreaterThan(20);
  });

  it('ротирует масло, если вчера было то же самое', () => {
    const recent = [{ date: '2026-12-12', aromaId: 'marjoram', aroma: 'Майоран' }];
    const rec = run('спокойно и уверенно', recent);
    expect(rec.dominant).toBe('trust');
    expect(rec.aromaId).toBe('lavender');
  });

  it('оставляет масло, если вчерашний отзыв «помогло»', () => {
    const recent = [
      { date: '2026-12-12', aromaId: 'marjoram', aroma: 'Майоран', eveningFeedback: 'better' as const },
    ];
    const rec = run('спокойно и уверенно', recent);
    expect(rec.aromaId).toBe('marjoram');
  });

  it('сегодняшняя запись не считается вчерашней', () => {
    const recent = [{ date: today, aromaId: 'marjoram', aroma: 'Майоран' }];
    const rec = run('спокойно и уверенно', recent);
    expect(rec.aromaId).toBe('marjoram');
  });
});

describe('pickContextFromHistory', () => {
  it('считает серию одинаковых масел подряд', () => {
    const ctx = pickContextFromHistory(
      [
        { date: '2026-12-12', aromaId: 'marjoram' },
        { date: '2026-12-11', aromaId: 'marjoram' },
        { date: '2026-12-10', aromaId: 'lavender' },
      ],
      today,
    );
    expect(ctx.yesterdayOilId).toBe('marjoram');
    expect(ctx.repeatCount).toBe(2);
  });

  it('находит id по названию, если aromaId не сохранён', () => {
    const ctx = pickContextFromHistory([{ date: '2026-12-12', aroma: 'Лаванда' }], today);
    expect(ctx.yesterdayOilId).toBe('lavender');
  });

  it('пустая история даёт пустой контекст', () => {
    expect(pickContextFromHistory([], today)).toEqual({});
  });
});
