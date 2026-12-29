import { describe, expect, it } from 'vitest';
import { OIL_DATABASE } from './oilDatabase';
import { OIL_EMOTIONAL_PROFILES, getOilEmotionalProfile } from './oilEmotionalProfiles';

describe('OIL_EMOTIONAL_PROFILES', () => {
  it('покрывает все масла из рекомендательной базы', () => {
    expect(OIL_EMOTIONAL_PROFILES).toHaveLength(44);
    const profileIds = new Set(OIL_EMOTIONAL_PROFILES.map((profile) => profile.id));
    for (const oil of OIL_DATABASE) {
      expect(profileIds.has(oil.id), oil.id).toBe(true);
    }
  });

  it('не содержит дублей и пустых полей', () => {
    const ids = OIL_EMOTIONAL_PROFILES.map((profile) => profile.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const profile of OIL_EMOTIONAL_PROFILES) {
      expect(profile.name.length, profile.id).toBeGreaterThan(0);
      expect(profile.minus.length, profile.id).toBeGreaterThan(0);
      expect(profile.plus.length, profile.id).toBeGreaterThan(0);
      expect(profile.minusText.length, profile.id).toBeGreaterThan(0);
      expect(profile.plusText.length, profile.id).toBeGreaterThan(0);
      expect(profile.minusText, profile.id).toContain(`«${profile.name}»`);
      expect(profile.plusText, profile.id).toContain(`«${profile.name}»`);
    }
  });

  it('использует самостоятельные нейтральные тексты без старых префиксов', () => {
    for (const profile of OIL_EMOTIONAL_PROFILES) {
      expect(profile.minusText, profile.id).not.toMatch(/^Когда в минусе/);
      expect(profile.plusText, profile.id).not.toMatch(/^Когда в плюсе/);
      expect(profile.minusText, profile.id).not.toMatch(/Бог|духов|исцел|вибрац|чакр|медицин|лечит/i);
      expect(profile.plusText, profile.id).not.toMatch(/Бог|духов|исцел|вибрац|чакр|медицин|лечит/i);
    }
  });

  it('находит профиль по id и возвращает undefined для неизвестного масла', () => {
    expect(getOilEmotionalProfile('rose')?.name).toBe('Роза');
    expect(getOilEmotionalProfile('unknown_oil')).toBeUndefined();
  });
});
