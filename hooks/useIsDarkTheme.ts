import { useEffect, useState } from 'react';

/**
 * Текущая тема «по факту»: `ThemeContext` хранит выбор пользователя (light/dark/system),
 * а реальное оформление живёт классом на `<html>`. Здесь читаем именно класс — он же
 * учитывает системную тему и реакцию на её смену на лету.
 */
const readIsDark = (): boolean => {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
};

export const useIsDarkTheme = (): boolean => {
  const [isDark, setIsDark] = useState<boolean>(readIsDark);

  useEffect(() => {
    const root = document.documentElement;
    setIsDark(readIsDark());

    const observer = new MutationObserver(() => setIsDark(readIsDark()));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = () => setIsDark(readIsDark());
    media.addEventListener('change', onMediaChange);

    return () => {
      observer.disconnect();
      media.removeEventListener('change', onMediaChange);
    };
  }, []);

  return isDark;
};
