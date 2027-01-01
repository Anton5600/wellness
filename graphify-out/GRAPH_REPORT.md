# Graph Report - wellness  (2027-01-01)

## Corpus Check
- 186 files · ~168,415 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1162 nodes · 2718 edges · 74 communities (63 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6ac8971d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- HistoryScreen.tsx
- initBreathing
- devDependencies
- PullToRefresh.tsx
- shortlist.ts
- WearableService
- dependencies
- «Внутренний Компас» — защита проекта перед экспертами
- ProgressScreen.tsx
- aromaRecommendationService.ts
- compilerOptions
- server.ts
- EntryBridgeScreen.tsx
- MyTrackerService
- Интеграция автообновлений Capgo (Capacitor Updater)
- Как опубликовать приложение в Apple App Store
- Как опубликовать приложение в RuStore
- Черновик шаблонов для 44 масел
- BreathingCircle.tsx
- capacitor.config.ts
- CLAUDE.md
- vite.config.ts
- DailyRitual.tsx
- practices/index.ts
- OperationType
- firestoreService.ts
- App.tsx
- ProfileScreen.tsx
- CompassService
- devBridgeOverride.ts
- Продвижение «Внутреннего компаса»: аудит и план на 90 дней
- scene.js
- types.ts
- scripts
- property.test.ts
- localRecommendation.ts
- inference.ts
- oilReasons.test.ts
- sync-version.mjs
- «Внутренний компас» — лендинг
- Запуск и проверка приложения в Android Studio
- TEST_PLAN — прогон всех этапов за один вечер
- ACTUAL_STATUS — сверка кода и документации
- Передеплой на Amvera (после удаления приложения)
- OnboardingResultScreen.tsx
- package.json
- 3. Архитектура экранов (пространственный UX)
- «Внутренний компас»
- check-devtools.mjs
- optimize-cards.mjs
- serve.mjs
- 5. Критические микро-сценарии (краевые случаи)
- esbuild
- fast-check
- @types/cors
- typescript
- vite
- vitest
- build-test.mjs
- patternMemory.ts
- DashboardScreen.tsx
- useAuth
- EmotionalGraphEntry
- compassService.ts
- pattern.ts
- StreakInfo
- AdminScreen.tsx
- AuthContext.tsx
- breathing.ts
- EveningFeedback

## God Nodes (most connected - your core abstractions)
1. `useAuth()` - 49 edges
2. `Черновик шаблонов для 44 масел` - 45 edges
3. `CompassService` - 43 edges
4. `EmotionKey` - 41 edges
5. `DailyRitual()` - 25 edges
6. `EmotionalGraphEntry` - 24 edges
7. `PlutchikVector` - 22 edges
8. `startServer()` - 21 edges
9. `devToolsEnabled()` - 20 edges
10. `inferEmotionState()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `PatternCardProps` --references--> `TimeOfDayPattern`  [EXTRACTED]
  components/PatternCard.tsx → services/recommendation/pattern.ts
- `PlutchikWheelProps` --references--> `PlutchikVector`  [EXTRACTED]
  components/PlutchikWheel.tsx → types.ts
- `EmotionMeta` --references--> `EmotionKey`  [EXTRACTED]
  components/PlutchikWheel.tsx → types.ts
- `HistoryScreen()` --calls--> `useAuth()`  [EXTRACTED]
  screens/HistoryScreen.tsx → context/AuthContext.tsx
- `SecurityScreen()` --calls--> `useAuth()`  [EXTRACTED]
  screens/SecurityScreen.tsx → context/AuthContext.tsx

## Import Cycles
- None detected.

## Communities (74 total, 11 thin omitted)

### Community 0 - "HistoryScreen.tsx"
Cohesion: 0.14
Nodes (10): CheckInScreen, HistoryScreen, ResourcesScreen, BottomNavBar(), NavItemProps, CRISIS_RESOURCES, CrisisResource, GROUNDING_EXERCISES (+2 more)

### Community 1 - "initBreathing"
Cohesion: 0.11
Nodes (25): animateTextSwap(), buildMoodChart(), initBreathing(), ease(), frame(), setIcon(), start(), stop() (+17 more)

### Community 2 - "devDependencies"
Cohesion: 0.13
Nodes (15): @capacitor/assets, @capacitor/cli, devDependencies, @capacitor/assets, @capacitor/cli, tsx, @types/express, @types/react (+7 more)

### Community 3 - "PullToRefresh.tsx"
Cohesion: 0.30
Nodes (12): findScroller(), isAtTop(), PullToRefresh(), PullToRefreshProps, ENGAGE_AT, isRefreshTriggered(), MAX_PULL, PULL_RESISTANCE (+4 more)

### Community 4 - "shortlist.ts"
Cohesion: 0.16
Nodes (19): chronotypeForHour(), DEFAULT_CONFIG, RecommendationConfig, bannedOilIds(), EveningFeedbackEntry, now, candidateShortlist(), CandidateShortlistInput (+11 more)

### Community 5 - "WearableService"
Cohesion: 0.10
Nodes (14): AromaBreathingModal(), AromaBreathingModalProps, parsePattern(), Phase, WearableWidgetProps, AromaBioRecommendation, BioImpactRecord, BiometricsData (+6 more)

### Community 6 - "dependencies"
Cohesion: 0.05
Nodes (41): @capacitor/android, @capacitor/app, @capacitor/browser, @capacitor/core, @capacitor/haptics, @capacitor/ios, @capacitor/local-notifications, @capgo/capacitor-updater (+33 more)

### Community 7 - "«Внутренний Компас» — защита проекта перед экспертами"
Cohesion: 0.17
Nodes (12): 0. Резюме (elevator pitch), 10. Качество и сопровождение, 11. Статус реализации (честная карта), 12. Честные ограничения (называем сами, до вопросов), 1. Проблема и решение, 2. Научно-методологическая база, 4. Путь пользователя по дням (временной UX, progressive disclosure), 6. Техническая архитектура (+4 more)

### Community 8 - "ProgressScreen.tsx"
Cohesion: 0.20
Nodes (11): ProgressScreen, SymbolsDictionaryScreen, FeatureLock(), FeatureLockProps, SYNC_EVENT, FEATURE_DAYS, FeatureKey, useUnlockedFeatures() (+3 more)

### Community 9 - "aromaRecommendationService.ts"
Cohesion: 0.10
Nodes (31): NotificationsScreen, RitualSetupScreen, pad2(), TimeWheelPicker(), TimeWheelPickerProps, WheelColumnProps, WheelItem, NotificationsScreen() (+23 more)

### Community 10 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM, DOM.Iterable, ES2022, node, compilerOptions, allowImportingTsExtensions, allowJs, experimentalDecorators (+12 more)

### Community 11 - "server.ts"
Cohesion: 0.28
Nodes (15): findOilByName(), emotionalReasonFor(), defaultAromaReason(), defaultInsight(), defaultTomorrowTeaser(), ensureAdminAuth(), mintFirebaseCustomToken(), MODE_REASON (+7 more)

### Community 12 - "EntryBridgeScreen.tsx"
Cohesion: 0.06
Nodes (32): App(), EntryBridgeScreen, AuraBackdrop(), blobGradient(), readIsDark(), useIsDarkTheme(), root, rootElement (+24 more)

### Community 13 - "MyTrackerService"
Cohesion: 0.18
Nodes (5): LegalScreen, privacyPolicyText, termsOfServiceText, MyTrackerService, Window

### Community 14 - "Интеграция автообновлений Capgo (Capacitor Updater)"
Cohesion: 0.18
Nodes (10): 1. Подготовка архива обновлений, 1. Подготовка и вход, 2. Вызов обновления из React, 2. Первая инициализация приложения в облаке, 3. Сборка и отправка обновления, Вариант 1: Использование облака Capgo (Рекомендуется), Вариант 2: Самостоятельный хостинг (Self-Hosting), Интеграция автообновлений Capgo (Capacitor Updater) (+2 more)

### Community 15 - "Как опубликовать приложение в Apple App Store"
Cohesion: 0.29
Nodes (7): Важные нюансы, Как опубликовать приложение в Apple App Store, Шаг 1: Подготовка, Шаг 2: Сборка проекта, Шаг 3: Настройка в Xcode, Шаг 4: Тестирование на iPhone, Шаг 5: Публикация в App Store

### Community 16 - "Как опубликовать приложение в RuStore"
Cohesion: 0.29
Nodes (6): Как опубликовать приложение в RuStore, Полезные советы, Шаг 1: Подготовка на компьютере, Шаг 2: Сборка приложения, Шаг 3: Создание APK/AAB файла, Шаг 4: Публикация в RuStore

### Community 17 - "Черновик шаблонов для 44 масел"
Cohesion: 0.04
Nodes (45): Бергамот (`bergamot`), Бессмертник (`helichrysum`), Ветивер (`vetiver`), Гвоздика (`clove`), Герань (`geranium`), Грейпфрут (`grapefruit`), Дикий апельсин (`wild_orange`), Дип Блю (смесь) (`deep_blue`) (+37 more)

### Community 25 - "DailyRitual.tsx"
Cohesion: 0.05
Nodes (72): PracticeScreen, DailyRitual(), findCrossedUnlock(), QUICK_OPTIONS, UNLOCK_FEATURE_LABELS, Disclosure(), DisclosureProps, formatTime() (+64 more)

### Community 26 - "practices/index.ts"
Cohesion: 0.16
Nodes (28): BodyScanPractice(), zoneIndexFor(), ZONES, ExpressiveWritingPractice(), LOCAL_STARTERS, breathPhase(), buildPath(), FingerTracingPractice() (+20 more)

### Community 27 - "OperationType"
Cohesion: 0.29
Nodes (7): OperationType, CREATE, DELETE, GET, LIST, UPDATE, WRITE

### Community 28 - "firestoreService.ts"
Cohesion: 0.07
Nodes (69): AdminOilsScreen, AdminOrdersScreen, CabinetScreen, CartScreen, QuizResultScreen, EmotionSymbol(), EmotionSymbolProps, TELEGRAM_USERNAME (+61 more)

### Community 29 - "App.tsx"
Cohesion: 0.15
Nodes (10): ProfileGateState, RequireNoOnboarding(), RequireOnboarding(), SecurityScreen, sleep(), usePlutchikProfileGate(), LockScreen(), LockScreenProps (+2 more)

### Community 30 - "ProfileScreen.tsx"
Cohesion: 0.28
Nodes (7): ProfileScreen, Theme, ThemeContext, ThemeContextType, ThemeProvider(), useTheme(), ProfileScreen()

### Community 31 - "CompassService"
Cohesion: 0.17
Nodes (3): CompassService, buildDevEntryContext(), TimeOfDayPattern

### Community 32 - "devBridgeOverride.ts"
Cohesion: 0.17
Nodes (24): DevBridgeTester(), PATTERN_OPTIONS, SCENARIO_LABELS, UNLOCK_OPTIONS, DevDateTraveller(), shiftDays(), toDateStr(), StreakDayScroller() (+16 more)

### Community 33 - "Продвижение «Внутреннего компаса»: аудит и план на 90 дней"
Cohesion: 0.07
Nodes (26): 10. Что можно внедрить в коде сразу, 11. Статус на 24.12.2026, 1. Коротко: что делать в первую очередь, 2. Позиционирование, 3. Аудит текущей воронки, 4. Метрики и события, 5.1. Продуктовый рост (делать в первую очередь), 5.2. Партнёры и B2B2C — недооценённый канал (+18 more)

### Community 34 - "scene.js"
Cohesion: 0.18
Nodes (13): clamp(), compile(), draw(), frame(), initCurrent(), lerp(), measure(), program() (+5 more)

### Community 35 - "types.ts"
Cohesion: 0.16
Nodes (13): OIL_DATABASE, EXPECTED_BY_DYAD, circle, crescent, fixture, star, CompassSettings, MixedEmotionKey (+5 more)

### Community 36 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, android, android:prepare, android:prepare:test, android:run, build, build:test, check:devtools (+10 more)

### Community 37 - "property.test.ts"
Cohesion: 0.18
Nodes (12): NEGATIVE_EMOTIONS, classifyPulse(), computeDailyVector(), DIRECTION_THRESHOLD, EMOTION_KEYS, negativityOf(), PULSE_CONFIG, PulseDirection (+4 more)

### Community 38 - "localRecommendation.ts"
Cohesion: 0.23
Nodes (11): DailyOilCandidate, DailyPickContext, pickDailyOil(), oils, buildLocalRecommendation(), INSIGHT_BY_EMOTION, LocalRecommendation, oilIdOf() (+3 more)

### Community 39 - "inference.ts"
Cohesion: 0.20
Nodes (16): dyadFor(), DYADS, isAdjacent(), bumpDominant(), bumpPair(), DEFAULT_PLUTCHIK, DOMINANT_BUMP, hasKeyword() (+8 more)

### Community 40 - "oilReasons.test.ts"
Cohesion: 0.17
Nodes (12): EmotionMeta, EMOTIONS, PlutchikWheel(), PlutchikWheelProps, EMOTION_OILS, EmotionOilBinding, oilsForEmotion(), primaryOilFor() (+4 more)

### Community 41 - "sync-version.mjs"
Cohesion: 0.18
Nodes (9): args, changes, codeArg, dryRun, [, major, minor, patch], match, pkg, pkgPath (+1 more)

### Community 42 - "«Внутренний компас» — лендинг"
Cohesion: 0.18
Nodes (10): 3D-сцена, SEO, аналитика и индексация, «Внутренний компас» — лендинг, Данные и ссылки, Деплой, Запуск, Интерактив, Структура (+2 more)

### Community 43 - "Запуск и проверка приложения в Android Studio"
Cohesion: 0.22
Nodes (9): 0. Что уже готово на этой машине, 1. Главное правило: Android Studio не собирает веб-часть, 2. Запуск в Android Studio, 3. Что проверить и что должно получиться, 4. Отладка WebView (консоль, сеть, ошибки JS), 5. Если что-то не так, 6. Релиз (для RuStore) — пока не готово, Запуск и проверка приложения в Android Studio (+1 more)

### Community 44 - "TEST_PLAN — прогон всех этапов за один вечер"
Cohesion: 0.22
Nodes (8): 1. Что и на каком дне открывается (по коду, не по документации), 2. Два прохода, 3. Три инструмента на дашборде, 4. Сценарий прохода A, 5. Полный чек-лист функций, 6. Сброс состояния между прогонами, 7. Ограничения, TEST_PLAN — прогон всех этапов за один вечер

### Community 45 - "ACTUAL_STATUS — сверка кода и документации"
Cohesion: 0.25
Nodes (8): 1. Baseline (не «по словам», а запущено), 2. Карта приложения, 3. Контуры данных, 4. Расхождения `PROJECT_DEFENSE.md` ↔ код, 5. Не подключено (мёртвый код), 6. Техдолг с приоритетом, 7. Предлагаемые срезы (по возрастанию риска), ACTUAL_STATUS — сверка кода и документации

### Community 46 - "Передеплой на Amvera (после удаления приложения)"
Cohesion: 0.25
Nodes (7): 0. Перед началом, 1. Создать приложение, 2. Переменные окружения, 3. Сборка и запуск, 4. Проверка, 5. Если GitHub-интеграция недоступна, Передеплой на Amvera (после удаления приложения)

### Community 47 - "OnboardingResultScreen.tsx"
Cohesion: 0.19
Nodes (12): OnboardingResultScreen, QuizQuestionScreen, QUIZ_QUESTIONS, OnboardingResultScreen(), QuizQuestionScreen(), dominantEmotionOf(), EMOTION_KEYS, ALL_EMOTIONS (+4 more)

### Community 48 - "package.json"
Cohesion: 0.25
Nodes (7): author, description, license, name, private, type, version

### Community 49 - "3. Архитектура экранов (пространственный UX)"
Cohesion: 0.25
Nodes (8): 3.1 Онбординг и калибровка, 3.2 Дашборд «Сегодня» (точка входа в привычку), 3.3 Микро-ввод (шторка, 5–10 секунд), 3.4 Инсайт и рекомендация («меня поняли»), 3.5 Практика (AromaBreathing Modal), 3.6 История и динамика, 3.7 Профиль и аптечка dōTERRA, 3. Архитектура экранов (пространственный UX)

### Community 50 - "«Внутренний компас»"
Cohesion: 0.29
Nodes (7): Быстрый старт, Версия приложения, «Внутренний компас», Нативные проекты, Проверки, Скрипты, Стек

### Community 51 - "check-devtools.mjs"
Cohesion: 0.33
Nodes (5): assetsDir, escaped, expectTools, hits, root

### Community 52 - "optimize-cards.mjs"
Cohesion: 0.33
Nodes (4): dir, pngs, root, saved

### Community 53 - "serve.mjs"
Cohesion: 0.50
Nodes (3): port, root, types

### Community 54 - "5. Критические микро-сценарии (краевые случаи)"
Cohesion: 0.50
Nodes (4): 5.1 «У меня нет масла», 5.2 «Красная зона» (кризис, self-harm), 5.3 Офлайн, 5. Критические микро-сценарии (краевые случаи)

### Community 62 - "patternMemory.ts"
Cohesion: 0.24
Nodes (14): AppliedPattern, applyPattern(), dismissPattern(), getPatternMemory(), hasEveningHarderBias(), markPatternSeen(), PatternMemory, readLocal() (+6 more)

### Community 63 - "DashboardScreen.tsx"
Cohesion: 0.20
Nodes (11): AdminCardsScreen, EMOTIONS, METAPHORIC_CARDS, MetaphoricCard, getQuoteForDay(), getRandomQuote(), LOCAL_QUOTES, Quote (+3 more)

### Community 64 - "useAuth"
Cohesion: 0.26
Nodes (10): AppRoutes(), AppShell(), VerifyEmailScreen, useAuth(), syncNow(), useFirestoreSync(), SignInScreen(), VerifyEmailScreen() (+2 more)

### Community 66 - "EmotionalGraphEntry"
Cohesion: 0.20
Nodes (8): parseDyad(), colorForDominant(), colorForDyad(), EMOTION_HEX, hexToRgb(), isValidHexColor(), LocalRecommendationInput, EmotionalGraphEntry

### Community 67 - "compassService.ts"
Cohesion: 0.24
Nodes (7): DEFAULT_PLUTCHIK, defaultProfile(), defaultStreak(), computeUnlockedFeatures(), UNLOCK_DAYS, PlutchikProfile, UnlockedFeatures

### Community 68 - "pattern.ts"
Cohesion: 0.26
Nodes (10): average(), buildPattern(), detectTimeOfDayPattern(), EmotionSample, flattenEmotionSamples(), mostFrequentNegative(), negativityOf(), PatternState (+2 more)

### Community 69 - "StreakInfo"
Cohesion: 0.50
Nodes (4): computeStreakTransition(), daysBetween(), missedDays(), StreakInfo

### Community 70 - "AdminScreen.tsx"
Cohesion: 0.40
Nodes (5): AdminScreen, AdminScreen(), AdminStats, FirestoreErrorInfo, handleFirestoreError()

### Community 71 - "AuthContext.tsx"
Cohesion: 0.47
Nodes (5): AuthContext, AuthContextType, AuthProvider(), deleteAllUserData(), User

### Community 72 - "breathing.ts"
Cohesion: 0.60
Nodes (4): breathingPatternFor(), parseBreathPattern(), PATTERN_DEFAULT, PATTERN_STUCK

### Community 73 - "EveningFeedback"
Cohesion: 0.60
Nodes (3): eveningFeedbackOptions(), FeedbackOption, EveningFeedback

## Knowledge Gaps
- **356 isolated node(s):** `ProfileGateState`, `config`, `AromaBreathingModalProps`, `Phase`, `NavItemProps` (+351 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CompassService` connect `CompassService` to `HistoryScreen.tsx`, `EmotionalGraphEntry`, `compassService.ts`, `property.test.ts`, `StreakInfo`, `ProgressScreen.tsx`, `aromaRecommendationService.ts`, `EntryBridgeScreen.tsx`, `OnboardingResultScreen.tsx`, `DailyRitual.tsx`, `App.tsx`, `DashboardScreen.tsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Why does `EmotionKey` connect `DailyRitual.tsx` to `EmotionalGraphEntry`, `compassService.ts`, `pattern.ts`, `property.test.ts`, `localRecommendation.ts`, `inference.ts`, `oilReasons.test.ts`, `ProgressScreen.tsx`, `aromaRecommendationService.ts`, `server.ts`, `shortlist.ts`, `OnboardingResultScreen.tsx`, `types.ts`, `practices/index.ts`, `firestoreService.ts`, `patternMemory.ts`, `CompassService`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Why does `useAuth()` connect `useAuth` to `HistoryScreen.tsx`, `AdminScreen.tsx`, `AuthContext.tsx`, `ProgressScreen.tsx`, `aromaRecommendationService.ts`, `EntryBridgeScreen.tsx`, `OnboardingResultScreen.tsx`, `DailyRitual.tsx`, `firestoreService.ts`, `App.tsx`, `ProfileScreen.tsx`, `DashboardScreen.tsx`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **What connects `ProfileGateState`, `config`, `AromaBreathingModalProps` to the rest of the system?**
  _356 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `HistoryScreen.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1437908496732026 - nodes in this community are weakly interconnected._
- **Should `initBreathing` be split into smaller, more focused modules?**
  _Cohesion score 0.10837438423645321 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._