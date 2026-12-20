import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

const appVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version as string

/**
 * Тяжёлые библиотеки выносим в отдельные чанки: они меняются редко и переживают
 * релизы в кеше, а вместе с `React.lazy` в `App.tsx` это режет и главный бандл.
 * Catch-all «vendor» намеренно не заводим — он склеивает всё обратно в один файл.
 */
const heavyLibs: Record<string, string[]> = {
  firebase: ['firebase', '@firebase'],
  charts: ['recharts', 'victory-vendor', 'd3-'],
  pdf: ['jspdf', 'html2canvas', 'canvg', 'dompurify'],
  motion: ['framer-motion', 'motion-dom', 'motion-utils'],
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Номер версии из package.json вшивается в бандл — экран «О программе» показывает
  // ровно ту версию, что реально установлена на устройстве.
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replace(/\\/g, '/')
          if (!path.includes('/node_modules/')) return undefined
          for (const [chunk, packages] of Object.entries(heavyLibs)) {
            if (packages.some((pkg) => path.includes(`/node_modules/${pkg}`))) return chunk
          }
          return undefined
        },
      },
    },
  },
})
