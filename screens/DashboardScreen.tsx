
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { useAuth } from '../context/AuthContext';
import { EmotionalGraphEntry } from '../types';
import { EMOTIONS } from '../constants';
import BottomNavBar from '../components/BottomNavBar';
import { useCart } from '../context/CartContext';
import { METAPHORIC_CARDS, MetaphoricCard } from '../data/cards';
import { getQuoteForDay, getRandomQuote } from '../data/quotes';
import DailyRitual from '../components/DailyRitual';
import { FeatureLock } from '../components/FeatureLock';
import { Disclosure } from '../components/Disclosure';
import { StreakDayScroller } from '../components/StreakDayScroller';
import { DevBridgeTester } from '../components/DevBridgeTester';
import { DevDateTraveller } from '../components/DevDateTraveller';
import { useUnlockedFeatures, FEATURE_DAYS } from '../hooks/useUnlockedFeatures';
import { compassService } from '../services/compassService';
import { initNotificationListeners } from '../services/notificationService';
import { SYNC_EVENT } from '../hooks/useFirestoreSync';

const LOADING_PHRASES = [
  "Настраиваем нейронные связи на дзен...",
  "Завариваем виртуальный чай, ожидайте...",
  "Собираем звезды для вашего напутствия...",
  "Синхронизируем алгоритмы с вашей аурой...",
  "Укрываем данные теплым пледом...",
  "Вслушиваемся в цифровой шепот Вселенной...",
  "Загружаем порцию доброты и спокойствия...",
  "Вычисляем траекторию внутреннего баланса...",
  "Синтезируем смысл из нулей, единиц и любви...",
  "Прогреваем серверы лучами виртуального солнца..."
];

const CartIcon: React.FC<{ navigate: any }> = ({ navigate }) => {
  const { cartCount } = useCart();
  return (
    <button 
      onClick={() => navigate('/cart')}
      className="relative flex items-center justify-center rounded-full size-10 bg-white dark:bg-sage/20 text-forest dark:text-primary active:scale-95 transition-transform"
    >
      <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
      {cartCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-primary text-white text-[10px] font-bold rounded-full size-4 flex items-center justify-center">
          {cartCount}
        </span>
      )}
    </button>
  );
};

const DashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<EmotionalGraphEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState<{text: string, author: string} | null>(getQuoteForDay());
  const [quoteLoading, setQuoteLoading] = useState(false);

  // Card of the day state
  const [cardRevealed, setCardRevealed] = useState(false);
  const [dailyCard, setDailyCard] = useState<MetaphoricCard | null>(null);
  
  const [synthesisText, setSynthesisText] = useState<string | null>(null);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [loadingPhrase, setLoadingPhrase] = useState(LOADING_PHRASES[0]);
  const [isStuck, setIsStuck] = useState(false);
  const [dayColor, setDayColor] = useState<string | undefined>();
  const { features, streak } = useUnlockedFeatures();

  // Карта дня: компактная строка показывает прогресс, содержимое — внутри раскрывашки.
  const cardsUnlocked = features?.cards ?? false;
  const cardDay = streak?.longest ?? 0;
  const cardProgress = Math.min(100, Math.round((cardDay / FEATURE_DAYS.cards) * 100));

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isSynthesizing) {
      setLoadingPhrase(LOADING_PHRASES[Math.floor(Math.random() * LOADING_PHRASES.length)]);
      interval = setInterval(() => {
        setLoadingPhrase(LOADING_PHRASES[Math.floor(Math.random() * LOADING_PHRASES.length)]);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isSynthesizing]);

  useEffect(() => {
    if (user) {
      const todayStr = new Date().toISOString().split('T')[0];
      const savedCardData = localStorage.getItem(`dailyMetaphoricCard_${user.uid}`);
      
      if (savedCardData) {
        try {
          const parsed = JSON.parse(savedCardData);
          if (parsed.date === todayStr && parsed.card) {
            const freshCard = METAPHORIC_CARDS.find(c => c.id === parsed.card.id);
            setDailyCard(freshCard || parsed.card);
            setCardRevealed(true);
          }
        } catch (e) {
          console.error('Error parsing saved metaphoric card data', e);
        }
      }
    }
  }, [user]);

  const drawCard = () => {
    if (!user) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const randomIndex = Math.floor(Math.random() * METAPHORIC_CARDS.length);
    const card = METAPHORIC_CARDS[randomIndex];
    setDailyCard(card);
    setCardRevealed(true);
    localStorage.setItem(`dailyMetaphoricCard_${user.uid}`, JSON.stringify({
      date: todayStr,
      card
    }));
  };

  useEffect(() => {
    initNotificationListeners(
      () => {
        const ritual = document.getElementById('daily-ritual');
        if (ritual) {
          ritual.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      },
      (practiceId) => navigate(`/practice/${practiceId}`)
    );
  }, []);

  useEffect(() => {
    if (!quote) {
      setQuote(getQuoteForDay());
    }
    setQuoteLoading(false);
  }, []);

  const handleRefreshQuote = () => {
    const currentText = quote?.text;
    const newQuote = getRandomQuote(currentText);
    setQuote(newQuote);
  };

  useEffect(() => {
    compassService.setCurrentUserId(user?.uid);
    let cancelled = false;

    const fetchHistory = async (silent: boolean) => {
      if (!silent) setLoading(true);
      try {
        const userHistory = await compassService.getHistory();
        if (!cancelled) setHistory(userHistory);
      } catch (error) {
        console.error("Failed to load history:", error);
      } finally {
        if (!silent) setLoading(false);
      }
    };

    const refreshStatus = () => {
      compassService.checkIsStuck().then((stuck) => {
        if (!cancelled) setIsStuck(stuck);
      });
      compassService.getRecentEntries(1).then((entries) => {
        if (!cancelled && entries[0]?.color) setDayColor(entries[0].color);
      });
    };

    void fetchHistory(false);
    refreshStatus();

    // После фоновой синхронизации с Firestore молча обновляем данные (без спиннера).
    const onSync = () => {
      void fetchHistory(true);
      refreshStatus();
    };
    window.addEventListener(SYNC_EVENT, onSync);

    return () => {
      cancelled = true;
      window.removeEventListener(SYNC_EVENT, onSync);
    };
  }, [user?.uid]);

  // Гейт «Утреннего моста»: если сегодняшнего ритуала ещё нет и мост сегодня не показан —
  // уводим на экран входа. После моста (маркер стоит) остаёмся на дашборде.
  useEffect(() => {
    if (!user) return;
    compassService.setCurrentUserId(user.uid);
    let cancelled = false;
    compassService.getTodayEntry().then((entry) => {
      if (cancelled) return;
      if (entry === null && !compassService.isBridgeShownToday()) {
        navigate('/entry');
      }
    });
    return () => { cancelled = true; };
  }, [user?.uid, navigate]);

  const latestEmotion = history.length > 0 ? EMOTIONS[history[0].dominant] : null;

  const handleSynthesis = async () => {
    if (!latestEmotion || !dailyCard) return;
    setIsSynthesizing(true);
    setSynthesisError(null);
    
    // В веб-браузере используем относительный путь /api/ai/synthesis.
    // На мобильном устройстве (Capacitor native) исключаем локальные IP (10.0.2.2, localhost)
    // и устаревшие домены, перенаправляя запрос на продуктивный сервер Amvera.
    let primaryUrl = '';
    if (Capacitor.isNativePlatform()) {
      const envUrl = import.meta.env.VITE_API_URL;
      const isLocalOrInvalid = !envUrl || 
        envUrl.includes('localhost') || 
        envUrl.includes('10.0.2.2') || 
        envUrl.includes('127.0.0.1') || 
        envUrl.includes('onrender') ||
        !envUrl.startsWith('http');
        
      primaryUrl = !isLocalOrInvalid ? envUrl : 'https://wellness-anton56.amvera.io';
    } else {
      primaryUrl = '';
    }

    const tryFetchSynthesis = async (baseUrl: string) => {
      const fullUrl = `${baseUrl}/api/ai/synthesis`;
      console.log(`Отправка запроса на: ${fullUrl}`);
      const res = await fetch(fullUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testResult: latestEmotion, card: dailyCard, quote })
      });
      return { res, url: fullUrl };
    };

    try {
      let fetchResult;
      try {
        fetchResult = await tryFetchSynthesis(primaryUrl);
      } catch (firstErr) {
        if (primaryUrl && primaryUrl !== 'https://wellness-anton56.amvera.io') {
          console.warn(`Запрос на ${primaryUrl} не удался. Пробуем основной сервер...`);
          fetchResult = await tryFetchSynthesis('https://wellness-anton56.amvera.io');
        } else {
          throw firstErr;
        }
      }

      const { res, url } = fetchResult;
      console.log(`Статус ответа (${url}): ${res.status}`);
      
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr) {
        throw new Error(`Invalid JSON response: ${text.slice(0, 50)}...`);
      }
      
      if (!res.ok || data.error) {
        setSynthesisError(data.error || "Произошла ошибка при синтезе.");
      } else if (data.result) {
        setSynthesisText(data.result);
      }
    } catch (e: any) {
      console.error(e);
      setSynthesisError(`Ошибка сети: ${e.message || 'Проверьте соединение'}`);
    } finally {
      setIsSynthesizing(false);
    }
  }

  return (
    <div className="pb-28 bg-background-light dark:bg-background-dark min-h-[100dvh]">
      <header
        className="flex items-center p-6 pb-2 justify-between"
        style={dayColor && /^#[0-9a-f]{6}$/i.test(dayColor)
          ? { background: `linear-gradient(180deg, ${dayColor}1f, transparent)` }
          : undefined}
      >
        <div className="flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center">
              <div className="bg-center bg-no-repeat aspect-square w-full bg-cover rounded-full border-2 border-primary" style={{backgroundImage: `url("https://storage.googleapis.com/aida-static/doterra/avatar.jpg")`}}></div>
          </div>
          <div className="flex-1">
              <p className="text-sage dark:text-[#a0c09d] text-xs font-medium uppercase tracking-wider">Добро пожаловать</p>
              <h1 className="text-forest dark:text-white text-xl font-extrabold leading-tight tracking-tight">Привет, {user?.name}</h1>
          </div>
        </div>
        <div className="flex gap-2 items-center justify-end">
            <CartIcon navigate={navigate} />
            <button 
                onClick={() => navigate('/notifications')}
                className="flex items-center justify-center rounded-full size-10 bg-white dark:bg-sage/20 text-forest dark:text-primary active:scale-95 transition-transform"
            >
                <span className="material-symbols-outlined text-[22px]">notifications</span>
            </button>
        </div>
      </header>

      {/* Dev-only: ползунок дня стрика для ручного прогона всех порогов разблокировок */}
      <StreakDayScroller />

      {/* Dev-only: «машина времени» — сдвиг «сегодня» для прогона стрика по датам (временная) */}
      <DevDateTraveller />

      {/* Dev-only: панель теста сценариев «Утреннего моста» (временная) */}
      <DevBridgeTester />

      <section className="px-6 py-6 space-y-4">
        {isStuck && (
          <button
            onClick={() => navigate('/resources')}
            className="w-full flex items-center gap-3 bg-amber-50 dark:bg-amber-500/10 rounded-2xl p-4 border border-amber-200 dark:border-amber-500/30 active:scale-[0.98] transition-transform"
          >
            <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-2xl">favorite</span>
            <div className="text-left flex-1">
              <p className="text-sm font-bold text-amber-800 dark:text-amber-300">Последние дни даются непросто</p>
              <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-0.5">Мы собрали практики и контакты поддержки</p>
            </div>
            <span className="material-symbols-outlined text-amber-600 dark:text-amber-400">chevron_right</span>
          </button>
        )}

        {/* Ежедневный ритуал — точка входа: микро-ввод → AI → дыхание → награда */}
        <div id="daily-ritual">
          <DailyRitual />
        </div>

        {/* Компактная строка состояния: эмоция + последние дни. Детали — в «Истории». */}
        <button
          type="button"
          onClick={() => navigate('/history')}
          className="w-full flex items-center gap-3 rounded-2xl bg-white/80 dark:bg-white/5 border border-gray-100 dark:border-gray-800 px-4 py-3 text-left active:scale-[0.99] transition-transform"
        >
          {loading ? (
            <span className="h-3 w-40 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ) : latestEmotion ? (
            <>
              <span className={`size-2.5 rounded-full ${latestEmotion.color}`} />
              <span className="text-sm font-medium text-forest dark:text-gray-200">
                Сейчас: <span className="font-bold">{latestEmotion.title}</span>
              </span>
              <span className="ml-auto flex items-center gap-1.5">
                {history.slice(1, 4).map((entry) => (
                  <span key={entry.date} className={`size-2 rounded-full ${EMOTIONS[entry.dominant].color}`} />
                ))}
              </span>
              <span className="material-symbols-outlined text-sage dark:text-gray-500 text-lg">chevron_right</span>
            </>
          ) : (
            <span className="text-sm text-sage dark:text-gray-400">Пока нет отметок — начните с ритуала</span>
          )}
        </button>

      </section>
      
      {/* Плитки «История/Динамика» убраны: они дублируют нижнюю навигацию. */}

      <section className="px-6 pb-4">
        <Disclosure
          title="Карта дня"
          icon="auto_awesome"
          subtitle={
            !cardsUnlocked
              ? `Откроется на ${FEATURE_DAYS.cards} дне · сейчас ${cardDay} дн.`
              : cardRevealed && dailyCard
                ? dailyCard.title
                : 'Вытянуть метафорическую карту'
          }
          trailing={
            !cardsUnlocked ? (
              <span className="text-xs font-bold text-sage dark:text-gray-400">{cardProgress}%</span>
            ) : undefined
          }
        >
        <FeatureLock unlocked={cardsUnlocked} title="Карта дня" dayRequired={FEATURE_DAYS.cards} currentDay={cardDay} inline>
        {!cardRevealed ? (
            <div 
                onClick={drawCard}
                className="bg-primary/10 dark:bg-primary/5 rounded-2xl p-6 border border-primary/20 aspect-[3/4] flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform"
                style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(152, 194, 129, 0.1) 0, rgba(152, 194, 129, 0.1) 10px, transparent 10px, transparent 20px)' }}
            >
                <div className="bg-white/90 dark:bg-black/20 backdrop-blur rounded-full p-4 mb-4 shadow-sm border border-primary/20">
                    <span className="material-symbols-outlined text-primary text-4xl">auto_awesome</span>
                </div>
                <p className="text-forest dark:text-white font-bold text-center">Вытянуть карту дня</p>
                <p className="text-sage dark:text-[#a0c09d] text-xs text-center mt-2">Метафорическое послание для вас на сегодня</p>
            </div>
        ) : dailyCard && (
            <div className="bg-white dark:bg-[#1a2d18] rounded-2xl overflow-hidden border border-[#e2e8e1] dark:border-sage/30 shadow-lg flex flex-col group">
                <div className="relative w-full aspect-[3/4] overflow-hidden bg-gray-900">
                    <div 
                        className="absolute inset-0 bg-cover bg-center blur-md opacity-30 scale-110" 
                        style={{ backgroundImage: `url("${dailyCard.image}")` }}
                    />
                    <div 
                        className="absolute inset-0 bg-contain bg-center bg-no-repeat transition-transform duration-500 group-hover:scale-105 z-10" 
                        style={{ backgroundImage: `url("${dailyCard.image}")` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10 z-10 pointer-events-none" />
                    
                    <div className="absolute top-4 right-4 bg-black/50 backdrop-blur text-white/90 px-3 py-1.5 rounded-full z-20 flex items-center gap-1.5 shadow-sm">
                      <span className="material-symbols-outlined shrink-0 text-sm">schedule</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider">Следующая завтра</span>
                    </div>
                </div>

                <div className="p-6 bg-beige-soft/30 dark:bg-black/10 flex flex-col border-t border-[#e2e8e1]/60 dark:border-sage/10">
                    <p className="text-primary text-xs font-bold uppercase tracking-widest mb-1.5">Ваша карта</p>
                    <h4 className="text-forest dark:text-white text-2xl font-extrabold mb-2 leading-tight">{dailyCard.title}</h4>
                    <p className="text-forest/80 dark:text-gray-200 text-sm font-medium leading-relaxed border-t border-primary/10 pt-3">
                        {dailyCard.message}
                    </p>
                </div>
            </div>
        )}
        </FeatureLock>
        </Disclosure>
      </section>

      <section className="px-6 pb-8">
        <Disclosure
          title="Мудрость дня"
          icon="format_quote"
          subtitle={quote ? `— ${quote.author}` : undefined}
        >
          <div className="flex-1">
            {quoteLoading ? (
              <div className="animate-pulse flex flex-col gap-2 pt-1">
                <div className="h-3 bg-primary/20 rounded w-full"></div>
                <div className="h-3 bg-primary/20 rounded w-5/6"></div>
              </div>
            ) : (
              <p className="text-forest dark:text-white text-sm font-bold italic leading-relaxed">«{quote?.text}»</p>
            )}
            <button
              onClick={handleRefreshQuote}
              className="mt-3 flex items-center gap-1 text-xs text-primary hover:text-primary-dark font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Другая фраза</span>
            </button>
          </div>
        </Disclosure>
      </section>

      {latestEmotion && cardRevealed && dailyCard && (
        <section className="px-6 pb-8">
            <div className="bg-gradient-to-br from-primary/20 to-sage/20 dark:from-primary/10 dark:to-sage/10 rounded-2xl p-6 border border-primary/30 relative overflow-hidden">
                <div className="absolute -top-10 -right-10 text-primary opacity-10">
                    <span className="material-symbols-outlined" style={{ fontSize: 150 }}>magic_button</span>
                </div>
                <div className="relative z-10 flex flex-col items-start gap-3">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="material-symbols-outlined text-primary">psychiatry</span>
                        <h3 className="text-forest dark:text-white text-lg font-bold">ИИ-Советник</h3>
                    </div>
                    
                    {!synthesisText ? (
                        <>
                            <p className="text-sm text-forest/80 dark:text-white/80 leading-relaxed mb-2">
                                Нейросеть проанализирует ваше состояние («{latestEmotion.title}») и Карту дня («{dailyCard.title}»), чтобы дать персональный совет.
                            </p>
                            {synthesisError && (
                                <p className="text-xs text-red-500 font-medium my-1 bg-red-50 dark:bg-red-950/30 p-2 rounded-lg border border-red-200 dark:border-red-800/30">
                                    {synthesisError}
                                </p>
                            )}
                            <button 
                                onClick={handleSynthesis}
                                disabled={isSynthesizing}
                                className={`w-full flex items-center justify-center gap-2 py-4 px-6 rounded-xl font-bold text-white transition-all duration-500 shadow-md ${
                                    isSynthesizing 
                                        ? "bg-gradient-to-r from-[#213e19] via-[#4d7d3d] to-[#142910] animate-gradient-shimmer cursor-not-allowed shadow-lg" 
                                        : "bg-gradient-to-r from-[#3e6831] to-[#608f4c] hover:from-[#2e4f24] hover:to-[#4b733a] active:scale-[0.98] cursor-pointer"
                                }`}
                            >
                                {isSynthesizing ? (
                                    <div className="flex flex-col items-center gap-1.5 py-1 w-full">
                                        <div className="flex items-center justify-center gap-2 text-white">
                                            <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                                            <span className="text-sm font-extrabold uppercase tracking-wider">Генерируем совет...</span>
                                        </div>
                                        <span className="text-xs font-semibold text-white/95 px-4 py-1 bg-black/20 rounded-full border border-white/10 animate-pulse text-center">
                                            {loadingPhrase}
                                        </span>
                                    </div>
                                ) : (
                                    <>
                                        <span className="material-symbols-outlined">insights</span>
                                        <span>Получить напутствие</span>
                                    </>
                                )}
                            </button>
                        </>
                    ) : (
                        <div className="bg-white/60 dark:bg-black/20 rounded-xl p-4 text-sm text-forest dark:text-gray-200 leading-relaxed space-y-3">
                            {synthesisText.split('\n\n').map((paragraph, i) => (
                                <p key={i}>{paragraph}</p>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
      )}

      <BottomNavBar />
    </div>
  );
};

export default DashboardScreen;
