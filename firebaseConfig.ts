import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Публичная конфигурация Firebase Web (не секрет: ключ и projectId и так видны
// в клиентском бандле, доступ к данным защищён правилами Firestore). Нужна как
// fallback: Amvera/CI могут не передать VITE_*-переменные на этапе сборки, и
// тогда приложение уходило в прод с apiKey: "YOUR_API_KEY" — ломались Auth,
// вход через Яндекс/VK и восстановление пароля.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDyLrpeGAN6HFhfk3SpEWPmqjk4Rv42Bc0",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "brazzz-5f4b8.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "brazzz-5f4b8",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "brazzz-5f4b8.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1001756294399",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1001756294399:web:d51d1b2d57fd86db2d60ca"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
// Явно указываем имя базы данных 'wellness'
export const db = getFirestore(app, 'wellness');
