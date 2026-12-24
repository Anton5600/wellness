# Передеплой на Amvera (после удаления приложения)

Приложение — Node-сервер (`dist/server.cjs`) + статика клиента в том же пакете. Конфиг уже в репозитории: [`amvera.yml`](amvera.yml), порт 3000, Node 22. Данные Firestore живут в Firebase и при удалении Amvera не пострадали.

## 0. Перед началом

1. Убедитесь, что свежие правки в GitHub (репозиторий `github.com/Anton5600/wellness`, ветка `main`):
   ```powershell
   cd D:\wellness
   git status
   git push origin main
   ```
   `.env` в git не попадает (это правильно) — значения возьмём из локального `D:\wellness\.env`.
2. Не коммитить `.env` и не пересылать ключи в чат.

## 1. Создать приложение

1. Зайти на <https://amvera.ru> под тем же аккаунтом (`Anton56`).
2. **Создать проект → Приложение (Node.js)**.
3. Подключить GitHub-репозиторий `Anton5600/wellness`, ветка `main`. Если предлагают выбрать конфигурацию — «свой `amvera.yml`» (файл уже в репозитории).
4. Технический домен `*.amvera.tech` заблокирован Рег.ру, поэтому к проекту нужно подключить собственный домен **`vnutrikompas.ru`** (раздел «Домены» в Amvera). Пропишите DNS-записи, которые покажет панель, и дождитесь выпуска SSL-сертификата.

## 2. Переменные окружения

В настройках проекта → «Переменные окружения» завести все значения из локального `D:\wellness\.env` (полный перечень — [`.env.example`](.env.example)):

```env
# клиент (вшиваются при сборке Vite)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_API_URL=https://vnutrikompas.ru
VITE_VK_APP_ID=
VITE_YANDEX_CLIENT_ID=

# LLM
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-chat
GEMINI_API_KEY=

# мост VK/Яндекс → Firebase Auth
VK_APP_ID=
VK_CLIENT_SECRET=
YANDEX_CLIENT_ID=
YANDEX_CLIENT_SECRET=

# SpeechKit (STT)
YANDEX_SPEECHKIT_API_KEY=
YANDEX_CLOUD_FOLDER_ID=

# Firebase Admin (сервер)
FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=
```

`FIREBASE_ADMIN_PRIVATE_KEY` вставлять как есть, с `\n` — сервер сам заменит их на переносы строк (`server.ts`).

## 3. Сборка и запуск

Нажать «Собрать» / «Задеплоить». Amvera по `amvera.yml` выполнит:

```
npm install --include=dev && npm run build
node dist/server.cjs
```

и откроет порт 3000. Локально `dist` и `node_modules` не загружать — платформа соберёт сама.

## 4. Проверка

1. `https://vnutrikompas.ru/api/health` → `{"status":"ok"}`.
2. Открыть корень сайта — загружается приложение.
3. Если домен изменился:
   - в настройках VK ID и Яндекс OAuth добавить redirect URI `https://<новый-домен>/api/auth/vk/callback` и `https://<новый-домен>/api/auth/yandex/callback`;
   - обновить `VITE_API_URL` в переменных Amvera (и в локальном `.env`);
   - в `services/apiBase.ts` запасной адрес `vnutrikompas.ru` заменить на новый (или обновить `.env` и пересобрать APK: `npm run android:prepare`, затем `gradlew clean assembleDebug`);
4. Проверить с телефона: ритуал → рекомендация, голос, вход VK/Яндекс, Firestore.

## 5. Если GitHub-интеграция недоступна

В настройках проекта Amvera показан Git-адрес — добавить его как remote и запушить `main` (ветку уточнить в консоли:

```powershell
git remote add amvera <git-адрес-из-Amvera>
git push amvera main
```

Либо загрузить архив репозитория без `node_modules`, `dist`, `.env`.
