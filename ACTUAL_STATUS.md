# ACTUAL_STATUS — сверка кода и документации

> Проверено 24.11.2026 на коммите `6ed4350` («2»), ветка `main`, рабочее дерево чистое.
> В документе только то, что подтверждено кодом или запуском. Заявления из `PROJECT_DEFENSE.md` здесь перепроверены и, где расходятся, помечены.

## 1. Baseline (не «по словам», а запущено)

| Проверка | Команда | Результат |
|---|---|---|
| Типы | `tsc --noEmit` | ✅ 0 ошибок |
| Тесты | `vitest run` | ✅ 255 тестов / 28 файлов, 6.0 с |
| Сборка | `npm run build` | ✅ vite 16.7 с + esbuild `dist/server.cjs` |

Замечания из сборки:
- главный чанк `dist/assets/index-*.js` — **2 076.74 кБ, gzip 596.32 кБ** (vite предупреждает: >500 кБ). Код-сплиттинга нет: `screens/*` не грузятся лениво, весь `App.tsx` и все экраны в одном чанке;
- vite ругается на устаревшие `esbuild`/`optimizeDeps.esbuildOptions` от `@vitejs/plugin-react` — не блокер.

## 2. Карта приложения

- **Экранов:** 27 (`screens/`), все подключены в `App.tsx` через `HashRouter`, кроме одного (см. §5).
- **Маршруты:** 27, включая гейты `RequireOnboarding` / `RequireNoOnboarding`.
- **Сервер:** 13 маршрутов Express 5 — `/api/health`, 7 шт. auth (VK/Яндекс), `/api/ai/synthesis`, `/api/ai/recommendation`, `/api/ai/practice-starters`, `/api/stt`, SPA-fallback `*all`.
- **Сервисов:** `services/` — 25 модулей, из них 12 чистых правил в `services/recommendation/` (`inference`, `shortlist`, `effectiveness`, `chronotype`, `wheelShape`, `breathing`, `color`, `unlock`, `pattern`, `pulse`, `dyads`, `entry`, `feedback`, `safety`, `streak`).
- **Данные:** `data/` — эмоции/масла/практики/цитаты/20 метафорических карт/кризисные ресурсы/`legal.ts` (52 КБ).

## 3. Контуры данных

**Основной — `emotionalGraph`** (так и задумано в PROJECT_DEFENSE §8):
`firestoreService.saveEmotionalGraphEntry / getEmotionalGraphEntry / getEmotionalGraphEntries / saveEmotionalGraphPulse / saveEveningFeedbackFirestore`, плюс `plutchikProfiles`, `streaks`, `userOils`, `orders`, `oils`.
Читают: `HistoryScreen` и `ProgressScreen` через `compassService.getHistory()` → `getEmotionalGraphEntries()`.

**Legacy — `emotionHistory`** (миграция не завершена):
- `firestoreService.saveEmotionHistory / getEmotionHistory / deleteAllUserData` — старый контур с локальным кешем;
- `AdminScreen` (внутренняя аналитика) читает `emotionHistory` напрямую;
- правила `firestore.rules` покрывают обе коллекции.

Итог: пользовательский UI на новом контуре, админка — на старом. Это единственное реальное «два контура», а не «экраны пусты».

## 4. Расхождения `PROJECT_DEFENSE.md` ↔ код

| § | Заявлено в документе | Фактически в коде |
|---|---|---|
| 10 | «62 теста / 10 файлов» | **255 тестов / 28 файлов** |
| 11 | «Миграция Динамики и карточки состояния — сейчас эти экраны пусты» | `ProgressScreen` читает `emotionalGraph`: радар недели (Recharts `RadarChart`), календарь эмоций на месяц, PDF-экспорт; `DashboardScreen` работает с `EmotionalGraphEntry` |
| 11 | «3 кнопки низкого ресурса — запланировано» | ✅ есть: `DailyRitual.QUICK_OPTIONS` — 🟢 Норм / 🟡 Так себе / 🔴 Тяжело (режим `quick`) |
| 11 | «перехват красной зоны до LLM — запланировано» | ✅ есть: `detectCrisis` в `DailyRitual` и `compassService` (до вызова LLM), экран кризиса с горячими линиями и заземлением 5-4-3-2-1 |
| 11 | «офлайн-бейдж — запланировано» | ✅ есть: `navigator.onLine` + событие `offline`, плашка «Синхронизируемся, когда появится сеть» |
| 11 | «метафорические карты (день 10) — запланировано» | ✅ есть: `data/cards.ts` (20 карт), `SymbolsDictionaryScreen`, `AdminCardsScreen` |
| 11 | «PDF-экспорт (день 30) — запланировано» | ✅ есть: `jsPDF` + `html2canvas` в `ProgressScreen` |
| 11 | «бленды (день 21) — запланировано» | ❌ нет: ни правил, ни каталога, ни экрана — ни одного упоминания `blend`/`бленд` в коде |

## 5. Не подключено (мёртвый код)

- `screens/WearablesScreen.tsx` (29 КБ) + `services/wearableService.ts` (11.8 КБ) + `components/WearableWidget.tsx` (7.3 КБ) — **маршрута `/wearables` нет**, файлы никто не импортирует. Функциональность написана, но недостижима из UI.
- `components/BreathingCircle.tsx` (5.2 КБ) — не используется (дыхание рисует `AromaBreathingModal`).

## 6. Техдолг с приоритетом

**P0 — влияет на релиз**
1. ~~Единый чанк 2.07 МБ~~ — **закрыто 28.11.2026**: `React.lazy` на 22 экрана + `manualChunks` (firebase / charts / pdf / motion). Главный чанк 2 076 кБ → **218 кБ**; recharts и jspdf грузятся только при входе в «Динамику» (`charts` 497 кБ, `pdf` 756 кБ — ленивые).
2. ~~Вес картинок — 56 МБ PNG в сборке~~ — **закрыто 28.11.2026**:
   - `public/cards/` (39.7 МБ, 20 файлов, **ноль ссылок в коде**) удалён из репозитория;
   - 20 используемых карт из `src/assets/cards` перекодированы в WebP q82 (`npm run images:optimize`): **16 484 КБ → 1 336 КБ (−92 %)**, размеры и вид сохранены;
   - `dist`: 58.8 МБ → **4.3 МБ**; APK: **67 МБ → 9.55 МБ**.
   - Побочная находка: инкрементальная упаковка AGP оставляла в старом APK ~50 МБ мёртвого места (zip-каталог в конце файла, содержимое — 20.5 МБ). После `gradlew clean` размер стал честным. Перед релизной сборкой нужен `clean`, иначе APK раздувается.
3. ~~Три разные версии~~ — **закрыто 24.11.2026**: `package.json` = `2.0.0` — единый источник, `npm run version:sync` переносит его в `versionName`/`versionCode` (Android) и `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` (iOS); `versionCode` выводится как `major*10000+minor*100+patch` (сейчас `20000`).
4. ~~`.env.example` рассинхронизирован~~ — **закрыто**: добавлены `DEEPSEEK_MODEL`, `YANDEX_CLIENT_ID`, `YANDEX_CLIENT_SECRET`, `VITE_YANDEX_CLIENT_ID`, файл разбит по группам.
5. ~~`android/gradle/wrapper/gradle-wrapper.jar` был битым~~ — **закрыто 24.11.2026**: `gradlew` падал с `Invalid or corrupt jarfile` (файл 74 КБ вместо 43 КБ), wrapper перегенерирован через Gradle 8.14.3. Проверено сборкой: `assembleDebug` → `app-debug.apk` (67 МБ, `com.wellness.app`, versionCode `20000`, versionName `2.0.0`, minSdk 24, targetSdk 36).
6. **Ключ подписи в публичном репозитории**: `wellness_key_rustore` (PKCS#12) закоммичен с первого коммита, репозиторий публичный. Смену ключа отложили сознательно 28.11.2026 — приложение опубликовано в RuStore (v7), ротация требует поддержки RuStore. До ротации релизы подписываются этим ключом.

**P1 — качество и поддержка**
4. Админ-аналитика на legacy `emotionHistory` — либо дочистить контур, либо оставить сознательно и записать это как решение.
5. ~~`PROJECT_DEFENSE.md` §10–§11 устарел~~ — **закрыто**: сверено с кодом, §10 и §11 переписаны.
6. ~~Нет CI~~ — **закрыто**: `.github/workflows/ci.yml` (node 22, `npm ci` → `tsc --noEmit` → `npm test` → `npm run build`).
7. ~~`android/` и `ios/` в `.gitignore`~~ — **закрыто**: нативные исходники версионируются (57 файлов Android + 19 iOS), корневой `.gitignore` больше не прячет проекты целиком — артефакты отсекаются `android/.gitignore`, `ios/.gitignore` и правилом `android/app/release/`; из индекса убраны сборочные `baselineProfiles/*.dm` и `output-metadata.json`; `*.jks` / `*.keystore` исключены явно.
8. **Гейты по дням расходятся с документацией и частично не работают** (найдено 06.12.2026): в коде пороги `4 / 8 / 14 / 21 / 30` (`services/recommendation/unlock.ts`), а в `PROJECT_DEFENSE.md` §4 расписаны `3 / 5 / 7 / 10 / 14 / 21 / 30`. Реально блокируются только три фичи: «Карта дня» (14), «Словарь символов» (21), PDF-экспорт (30). Флаги `eveningCheckin`, `mapDay`, `catalog` считаются, но нигде не проверяются — гейта в UI нет.
9. **Админка без защиты маршрута**: `/admin*` открывается по прямой ссылке любому авторизованному, а статус админа определяется жёстко зашитым email `akarpoff79@gmail.com` (`ProfileScreen`) или документом `admins/{uid}`.

**P2 — продуктовое**
10. Бленды (день 21) не реализованы, хотя заявлены в UX-пути.
11. Wearables: готовый код не подключён — решить, включаем или удаляем.
12. Тесты покрывают только чистые сервисы; UI-сценарии (ритуал целиком, онбординг, гейты) не покрыты.
13. `deleteAllUserData` в `firestoreService` нигде не вызывается — кнопки «удалить данные» в профиле нет, хотя функция есть.
14. ~~Рекомендации не менялись день ото дня~~ — **закрыто 13.12.2026**: офлайн-ветка собирала масло из трёх `if` с «Бергамотом» по умолчанию, поэтому любая эмоция, кроме грусти/радости/страха, получала Бергамот. Теперь локальный расчёт идёт по тому же контуру, что серверный (`services/recommendation/localRecommendation.ts`): привязка «эмоция → масло», шорт-лист по форме колеса и хронотипу, ротация от вчерашнего выбора (`dailyPick.ts`, отзыв «помогло» закрепляет масло). Плюс расширен словарь эмоций (нормально, напряжение, нет сил, выгорание, обида), отрицания ловятся и через пробел («не тревожно»), а в «Почему это масло» показываются слова, на которых сработал выбор.

## 7. Предлагаемые срезы (по возрастанию риска)

| Срез | Что делаем | Оценка | Риск |
|---|---|---|---|
| **A. Релизная гигиена** ✅ | `.env.example` ⇄ код; версии (`package.json` / `versionName` / `versionCode`) и `npm run version:sync`; README; CI; `PROJECT_DEFENSE.md` §10–§11 | сделано 24.11.2026 | низкий |
| **B. Code-splitting** ✅ | `React.lazy` на 22 экрана + `manualChunks` (firebase / charts / pdf / motion); главный чанк 2 076 → 218 кБ | сделано 28.11.2026 | средний (маршруты) |
| **B2. Вес картинок** ✅ | `public/cards` (39.7 МБ) удалён; карты → WebP q82 (−92 %, 16.5 МБ → 1.3 МБ); `dist` 58.8 → 4.3 МБ, APK 67 → **9.55 МБ** | сделано 28.11.2026 | низкий |
| **C. Legacy-контур** | Перевести `AdminScreen` на `emotionalGraph` или зафиксировать legacy как осознанное решение + пометить `@deprecated` | 1 заход | средний |
| **D. Wearables / бленды** | Решить судьбу готового, но недостижимого кода: подключить маршрут и навигацию либо удалить | 1 заход | средний |

Рекомендация: срезы **A** и **B** закрыты (24–28.11.2026). Следующий по эффекту — **B2**: 56 МБ картинок в сборке при 2.2 МБ JS, то есть 96 % веса APK — это картинки, а не код.
