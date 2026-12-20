import React, { useId, useState } from 'react';

interface DisclosureProps {
  /** Заголовок строки — то, что видно всегда. */
  title: React.ReactNode;
  /** Подпись под заголовком: короткий статус («откроется на 14 дне», автор цитаты). */
  subtitle?: React.ReactNode;
  /** Имя иконки Material Symbols слева. */
  icon?: string;
  /** Слот справа до стрелки: процент, бейдж, точка. */
  trailing?: React.ReactNode;
  /** Раскрыто ли по умолчанию. */
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Строка-раскрывашка: заголовок с подписью и плавно появляющееся содержимое.
 *
 * Нужна, чтобы второстепенные блоки не занимали экран: главное действие остаётся
 * видимым, а «почему это масло», карта дня, цитата раскрываются по тапу.
 * Реализация без библиотек: `grid-template-rows: 0fr → 1fr` анимируется браузером,
 * высоту вручную считать не нужно.
 */
export const Disclosure: React.FC<DisclosureProps> = ({
  title,
  subtitle,
  icon,
  trailing,
  defaultOpen = false,
  children,
  className,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#1f1f1f]/80 border border-gray-100 dark:border-gray-800 overflow-hidden ${
        className ?? ''
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-3 p-4 text-left active:scale-[0.99] transition-transform"
      >
        {icon && <span className="material-symbols-outlined text-primary text-[22px] shrink-0">{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-forest dark:text-white">{title}</span>
          {subtitle && (
            <span className="mt-0.5 block text-xs text-sage dark:text-gray-400">{subtitle}</span>
          )}
        </span>
        {trailing}
        <span
          aria-hidden
          className={`material-symbols-outlined text-sage dark:text-gray-400 transition-transform duration-300 ${
            open ? 'rotate-180' : ''
          }`}
        >
          expand_more
        </span>
      </button>

      <div
        id={contentId}
        aria-hidden={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4">{children}</div>
        </div>
      </div>
    </div>
  );
};

export default Disclosure;
