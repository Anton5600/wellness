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
1. Единый чанк 2.07 МБ (596 КБ gzip): на Android WebView это заметный холодный старт. Нужен `React.lazy` по маршрутам + manualChunks для recharts/jspdf/html2canvas/firebase.
2. `android/` и `ios/` в `.gitignore` → нативная конфигурация не версионируется: `versionCode 7`, `versionName "2.00"` живут только на диске. При переустановке системы/переходе на другую машину релиз не воспроизвести. `package.json` при этом `0.1.0` — три разных версии.
3. `.env.example` рассинхронизирован с кодом: используются, но не описаны `DEEPSEEK_MODEL`, `YANDEX_CLIENT_ID`, `YANDEX_CLIENT_SECRET`, `VITE_YANDEX_CLIENT_ID`.

**P1 — качество и поддержка**
4. Админ-аналитика на legacy `emotionHistory` — либо дочистить контур, либо оставить сознательно и записать это как решение.
5. `PROJECT_DEFENSE.md` §10–§11 устарел (см. §4) — документ для защиты, на нём будут ловить.
6. Нет CI: ни typecheck, ни тестов на push (`.github/` отсутствует).

**P2 — продуктовое**
7. Бленды (день 21) не реализованы, хотя заявлены в UX-пути.
8. Wearables: готовый код не подключён — решить, включаем или удаляем.
9. Тесты покрывают только чистые сервисы; UI-сценарии (ритуал целиком, онбординг, гейты) не покрыты.

## 7. Предлагаемые срезы (по возрастанию риска)

| Срез | Что делаем | Оценка | Риск |
|---|---|---|---|
| **A. Релизная гигиена** | `.env.example` ⇄ код; версии (`package.json` / `versionName` / `versionCode`) и `npm version`-скрипт; решение по `android/`+`ios/` в git; обновить `PROJECT_DEFENSE.md` §10–§11 | 1 заход | низкий |
| **B. Code-splitting** | `React.lazy` на тяжёлые экраны (Progress, Cabinet, Admin*, Wearables), `manualChunks`; замер «до/после» по `dist/assets` | 1 заход | средний (маршруты) |
| **C. Legacy-контур** | Перевести `AdminScreen` на `emotionalGraph` или зафиксировать legacy как осознанное решение + пометить `@deprecated` | 1 заход | средний |
| **D. Wearables / бленды** | Решить судьбу готового, но недостижимого кода: подключить маршрут и навигацию либо удалить | 1 заход | средний |

Рекомендация: **A** сейчас (полчаса, снимает вопросы на защите и в репозитории), затем **B** — самый ощутимый для пользователя эффект.
