import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { compassService } from '../services/compassService';
import {
  determineEntryScenario,
  getGreeting,
  EntryContext,
} from '../services/recommendation/entry';
import { PRACTICE_BY_ID } from '../data/practices';
import { EveningFeedback } from '../types';
import { getAuraScene, getDailyAura } from '../services/entryAura';
import { AuraBackdrop } from '../components/AuraBackdrop';
import { useIsDarkTheme } from '../hooks/useIsDarkTheme';

const FEEDBACK_OPTIONS: Array<{ value: EveningFeedback; label: string; icon: string }> = [
  { value: 'better', label: 'Помогло', icon: 'thumb_up' },
  { value: 'same', label: 'Так себе', icon: 'remove' },
  { value: 'worse', label: 'Не помогло', icon: 'thumb_down' },
];

// Частицы в день разблокировки: разлетаются от центра круга наружу.
const UNLOCK_PARTICLES = [
  { x: -34, y: -20 }, { x: 32, y: -26 }, { x: -30, y: 22 }, { x: 36, y: 16 },
  { x: 0, y: -40 }, { x: -40, y: -2 }, { x: 40, y: -2 }, { x: 0, y: 38 },
];

// Порог стрика, после которого «круг с мягким свечением» (гордость).
const STREAK_GLOW_DAYS = 8;

/**
 * «Утренний мост» — короткий (≈5 сек) переход «вчера → сегодня» перед ритуалом.
 * Определяет сценарий входа из вчерашнего контекста и мягко подводит к CTA «Как ты сейчас?».
 * Маркер «показан сегодня» ставится на монтировании, чтобы гейт дашборда не зациклился.
 */
const EntryBridgeScreen: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const uid = user?.uid ?? 'guest';

  const [ctx, setCtx] = useState<EntryContext | null>(null);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState(false);

  useEffect(() => {
    compassService.setCurrentUserId(uid);
    compassService.markBridgeShown();
    let cancelled = false;
    compassService.getEntryContext().then((c) => {
      if (!cancelled) setCtx(c);
    });
    return () => { cancelled = true; };
  }, [uid]);

  // Аура дня: своя на каждую дату. Считаем до раннего return, чтобы не нарушать
  // порядок хуков и показать цвет уже на спиннере загрузки.
  const isDark = useIsDarkTheme();
  const aura = useMemo(() => getDailyAura(compassService.getTodayDateStr()), []);
  const palette = isDark ? aura.dark : aura.light;
  const scene = useMemo(() => getAuraScene(aura, isDark), [aura, isDark]);
  const background = scene.base;

  // Колонка приложения ограничена 430px: отдаём градиент наружу через CSS-переменную,
  // а саму колонку на время экрана делаем прозрачной. Красит ровно один слой — иначе
  // внешний фон, колонка и пятна дают на стыке чёткую границу.
  // Layout-эффект: колонка должна стать прозрачной до первой отрисовки, иначе на тёмной
  // теме успевает мигнуть белая полоса.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add('entry-aura');
    root.style.setProperty('--entry-aura', background);
    return () => {
      root.classList.remove('entry-aura');
      root.style.removeProperty('--entry-aura');
    };
  }, [background]);

  if (!ctx) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const decision = determineEntryScenario(ctx);
  const greeting = getGreeting(ctx.timeOfDay, ctx.streak, ctx.yesterday.completed);
  const practice = ctx.yesterday.practiceId ? PRACTICE_BY_ID[ctx.yesterday.practiceId] : undefined;
  const yesterdayDate = compassService.getYesterdayDateStr();

  const isUnlockDay = ctx.today.isUnlockDay;
  const streakGlow = ctx.streak.longest >= STREAK_GLOW_DAYS;

  const saveFeedback = async (value: EveningFeedback) => {
    setFeedbackSaving(true);
    await compassService.saveEveningFeedback(yesterdayDate, value);
    setFeedbackDone(true);
    setFeedbackSaving(false);
  };

  const goToRitual = () => navigate('/');

  const yesterdayCard = (
    <div className="rounded-2xl bg-white dark:bg-[#1f1f1f] border border-gray-100 dark:border-gray-800 p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div
          className="size-10 shrink-0 rounded-full"
          style={{ backgroundColor: ctx.yesterday.color ?? '#98c281' }}
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-sage dark:text-gray-400">Вчера</p>
          <p className="font-bold text-forest dark:text-white truncate">
            {ctx.yesterday.oil ?? 'Ритуал'}
          </p>
        </div>
        {ctx.yesterday.eveningFeedbackDone && (
          <span className="flex items-center gap-1 text-xs font-bold text-primary">
            <span className="material-symbols-outlined text-base">check_circle</span>
            Помогло
          </span>
        )}
      </div>
      {practice && (
        <p className="mt-2 text-xs text-sage dark:text-gray-400">
          Практика: {practice.title}
        </p>
      )}
    </div>
  );

  return (
    <div className="relative overflow-hidden flex min-h-[100dvh] flex-col justify-center px-6 py-10">
      {/* Живой фон: крупные пятна дрейфуют и перекрёстно проявляются (как в плеере).
          Подложку рисует внешний контейнер через --entry-aura. */}
      <AuraBackdrop scene={scene} />

      {/* Тёплый свет разливается от центра (вчера был критический пульс). */}
      {decision.warmBackground && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          style={{ background: 'radial-gradient(circle at 50% 38%, rgba(251,191,36,0.30), transparent 62%)' }}
        />
      )}

      {/* Ритуал входа: точка мягко раскрывается в круг. Контекст: свечение / частицы. */}
      <div className="relative z-10 mb-6 flex justify-center">
        <motion.div
          className="relative size-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute inset-0 rounded-full"
            initial={{ scale: 0.05, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
            style={{
              background: `radial-gradient(circle, ${palette.glow}, transparent 70%)`,
              boxShadow: streakGlow ? `0 0 28px 8px ${palette.glow}` : undefined,
            }}
          />
          {isUnlockDay &&
            UNLOCK_PARTICLES.map((p, i) => (
              <motion.span
                key={i}
                className="absolute rounded-full"
                style={{ left: '50%', top: '50%', width: 6, height: 6, marginLeft: -3, marginTop: -3, background: '#f59e0b' }}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
                animate={{ x: p.x, y: p.y, opacity: [0, 1, 0], scale: [0, 1, 0.5] }}
                transition={{ duration: 1.1, delay: 0.4 + i * 0.06, ease: 'easeOut' }}
              />
            ))}
        </motion.div>
      </div>

      <div className="relative z-10 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
        >
          <p className="text-primary text-xs font-bold uppercase tracking-widest mb-2">Утренний мост</p>
          <h1 className="text-3xl font-extrabold text-forest dark:text-white leading-tight">{greeting}</h1>
        </motion.div>

        {decision.scenario === 'fresh_day' && (
          <>
            {ctx.yesterday.completed ? yesterdayCard : null}
            <div className="rounded-2xl bg-primary/10 dark:bg-primary/5 border border-primary/20 p-4">
              <p className="text-sm text-forest dark:text-gray-200 leading-relaxed">
                Сегодня — новый цвет и новое масло. Одно масло, одна практика.
              </p>
            </div>
          </>
        )}

        {decision.scenario === 'pending_feedback' && (
          <div className="rounded-2xl bg-white dark:bg-[#1f1f1f] border border-gray-100 dark:border-gray-800 p-5 shadow-sm">
            <p className="text-sm font-bold text-forest dark:text-white mb-1">Как сработало вчерашнее масло?</p>
            <p className="text-xs text-sage dark:text-gray-400 mb-4">
              Один ответ — и мы учтём его в следующих рекомендациях.
            </p>
            {!feedbackDone ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {FEEDBACK_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => saveFeedback(opt.value)}
                      disabled={feedbackSaving}
                      className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border font-bold text-xs transition-all border-gray-200 dark:border-gray-700 text-forest dark:text-gray-300 hover:bg-primary/10 active:scale-95 disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-lg">{opt.icon}</span>
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={goToRitual}
                  disabled={feedbackSaving}
                  className="mt-3 w-full text-center text-xs font-semibold text-sage dark:text-gray-400 underline underline-offset-2 disabled:opacity-50"
                >
                  Пропустить и начать сегодня
                </button>
              </>
            ) : (
              <p className="text-sm text-forest dark:text-gray-200 font-medium">Спасибо! Отзыв учтён.</p>
            )}
          </div>
        )}

        {decision.scenario === 'unfinished_practice' && (
          <div className="rounded-2xl bg-white dark:bg-[#1f1f1f] border border-gray-100 dark:border-gray-800 p-5 shadow-sm">
            <p className="text-sm text-forest dark:text-gray-200 leading-relaxed">
              Вчерашняя практика{ctx.yesterday.oil ? ` «${ctx.yesterday.oil}»` : ''} осталась
              {practice ? ` (${practice.title})` : ''} незавершённой. Это тоже забота о себе.
            </p>
            {practice && (
              <button
                onClick={() => navigate(`/practice/${practice.id}`)}
                className="mt-4 w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-white bg-primary hover:bg-primary-dark active:scale-[0.98] transition-all"
              >
                <span className="material-symbols-outlined">{practice.icon}</span>
                Завершить вчерашнюю
              </button>
            )}
            <button
              onClick={goToRitual}
              className="mt-2 w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-forest dark:text-white bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 active:scale-[0.98] transition-all"
            >
              Начать сегодня заново
            </button>
          </div>
        )}

        {decision.scenario === 'missed_day' && (
          <div className="rounded-2xl bg-white dark:bg-[#1f1f1f] border border-gray-100 dark:border-gray-800 p-5 shadow-sm space-y-3">
            <p className="text-sm text-forest dark:text-gray-200 leading-relaxed">
              Вчера был выходной — и это нормально.
            </p>
            <p className="text-sm font-bold text-forest dark:text-white">
              Твой стрик: {ctx.streak.current} дн.
              {ctx.missed === 1 ? ' (вчера — пауза)' : ' (пропуск)'}
            </p>
            <p className="text-sm text-sage dark:text-gray-400 leading-relaxed">
              Мы не считаем пропуски. Мы считаем возвращения.
            </p>
          </div>
        )}

        <button
          onClick={goToRitual}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-white bg-primary hover:bg-primary-dark active:scale-[0.98] transition-all shadow-md shadow-primary/20"
        >
          <span className="material-symbols-outlined">waving_hand</span>
          Как ты сейчас?
        </button>
      </div>
    </div>
  );
};

export default EntryBridgeScreen;
