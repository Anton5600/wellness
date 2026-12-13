import { describe, expect, it } from 'vitest';
import { DEFAULT_PLUTCHIK, inferEmotionState, scoreEmotions } from './inference';

const infer = (text: string) => inferEmotionState(text, DEFAULT_PLUTCHIK);

describe('распознавание эмоций — расширенный словарь', () => {
  it('«нормально» попадает в доверие, а не в неопознанное', () => {
    expect(infer('нормально').dominant).toBe('trust');
  });

  it('«нет сил» — грусть, а не ожидание', () => {
    expect(infer('нет сил совсем').dominant).toBe('sadness');
  });

  it('«напряжение» — страх, а не ожидание', () => {
    expect(infer('в теле напряжение').dominant).toBe('fear');
  });

  it('«выгорание» — грусть', () => {
    expect(infer('выгорание и апатия').dominant).toBe('sadness');
  });

  it('«обидно» — гнев', () => {
    expect(infer('обидно и несправедливо').dominant).toBe('anger');
  });
});

describe('отрицания', () => {
  it('«не тревожно» не считается тревогой', () => {
    const result = infer('не тревожно, спокойно');
    expect(result.dominant).toBe('trust');
    expect(scoreEmotions('не тревожно, спокойно').fear).toBe(0);
  });

  it('«неспокойно» не считается спокойствием', () => {
    expect(infer('мне неспокойно').dominant).toBe('fear');
  });
});

describe('прозрачность выбора', () => {
  it('возвращает слова, на которых сработала доминанта', () => {
    const result = infer('мне тревожно и страшно');
    expect(result.matchedWords.length).toBeGreaterThan(0);
    expect(result.matchedWords).toContain('тревож');
  });

  it('для неопознанного текста список слов пуст', () => {
    expect(infer('какой-то непонятный день').matchedWords).toEqual([]);
  });
});
