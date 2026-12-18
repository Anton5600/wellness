# «Внутренний компас»

Мобильное приложение для эмоционального самопознания: короткий микро-ввод состояния → векторная модель Плутчика → **одна** конкретная рекомендация на день (масло dōTERRA + минутная дыхательная практика).

Продакшн-контур: <https://wellness-anton56.mia0.amvera.tech>

## Стек

| Слой | Технологии |
|---|---|
| Клиент | React 18, Vite 5, HashRouter, Tailwind, Recharts, framer-motion |
| Нативно | Capacitor 8 (Android / iOS), Capgo (обновления веб-слоя) |
| Сервер | Express 5 (`server.ts` → `dist/server.cjs`), Yandex SpeechKit (STT) |
| Данные | Firebase Auth + Firestore (коллекции `emotionalGraph`, `plutchikProfiles`, `streaks`, `userOils`, `orders`, `oils`) |
| LLM | DeepSeek (основной) → Gemini (резерв) → локальный шаблон |
| Хостинг | Amvera (`amvera.yml`, Node 22, порт 3000) |

Архитектура, методология и карта функций — в [`PROJECT_DEFENSE.md`](PROJECT_DEFENSE.md). Что реально реализовано и что устарело в документации — в [`ACTUAL_STATUS.md`](ACTUAL_STATUS.md).

## Быстрый старт

```bash
npm install
cp .env.example .env      # заполнить значения (Firebase, ключи LLM, VK/Яндекс)
npm run dev               # Express + API на http://localhost:3000
```

Без `.env` приложение всё равно соберётся: `firebaseConfig.ts` подставляет заглушки, а LLM-слой уходит в локальный шаблон.

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | сервер + API через `tsx` с `.env` |
| `npm test` | vitest, 255 тестов / 28 файлов |
| `npm run verify` | `tsc --noEmit` + тесты (то же, что гоняет CI) |
| `npm run build` | `vite build` + esbuild-бандл сервера в `dist/server.cjs` |
| `npm start` | прод-запуск собранного сервера |
| `npm run version:sync` | перенос версии из `package.json` в нативные проекты |
| `npm run images:optimize` | PNG арта карт → WebP (идемпотентно, −92 % веса) |
| `npm run build:test` | прод-бандл с dev-панелями (день стрика, машина времени) — только для тестов |
| `npm run check:devtools` | падает, если dev-панели попали в релизный бандл (гоняется в CI) |
| `npm run android:prepare:test` | тестовая сборка + `cap sync` для прогона дней на устройстве |
| `npm run sync` / `npm run android` / `npm run ios` | Capacitor |

## Версия приложения

Единый источник — поле `version` в `package.json`. У нативных проектов свои копии, их синхронизирует скрипт:

```bash
npm run version:sync               # применить
npm run version:sync -- --dry-run  # только показать diff
npm run version:sync -- --code=8   # задать versionCode вручную
```

- `version` → `versionName` (Android) и `MARKETING_VERSION` (iOS);
- `versionCode` / `CURRENT_PROJECT_VERSION` выводятся из semver: `major*10000 + minor*100 + patch` (`2.0.0` → `20000`);
- `versionCode` может только расти: сторы не примут повтор или понижение.

## Нативные проекты

Исходники `android/` и `ios/` версионируются в git: манифесты, gradle-конфиги, иконки и сплэши. Артефакты сборки — нет: их отсекают `android/.gitignore`, `ios/.gitignore` и правило `android/app/release/` в корневом `.gitignore`. Ключи подписи (`*.jks`, `*.keystore`) в репозиторий не попадают.

```bash
npm run build && npm run sync   # скопировать web-сборку в нативные проекты
npm run android                 # открыть Android Studio
npm run ios                     # открыть Xcode

# релизный APK/AAB — только из чистой сборки:
cd android && ./gradlew clean bundleRelease
```

`clean` перед релизом обязателен: инкрементальная упаковка AGP дописывает новый APK поверх старого и оставляет мёртвое место (однажды так набежало 50 МБ при содержимом 20 МБ).

Иконки и сплэши генерируются из `assets/` через `@capacitor/assets`; гайды по стору — [`APP_STORE_GUIDE.md`](APP_STORE_GUIDE.md), [`RUSTORE_GUIDE.md`](RUSTORE_GUIDE.md), по OTA-обновлениям — [`CAPGO_GUIDE.md`](CAPGO_GUIDE.md). Пошаговый запуск и проверка на устройстве — [`RUN_ANDROID.md`](RUN_ANDROID.md).

## Проверки

`.github/workflows/ci.yml` на каждый push в `main` и каждый pull request гоняет `npm ci` → `tsc --noEmit` → `npm test` → `npm run build`.
