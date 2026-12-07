/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // El único chunk > 500 kB es el SDK de Firebase (~173 kB gzip), que no se puede dividir más.
    // Nuestro código y el admin quedan en chunks chicos (ver React.lazy en App.tsx).
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        // Separa las librerías grandes en archivos propios: cambian poco, así que el
        // navegador las mantiene en caché entre deploys (solo se re-descarga nuestro código).
        advancedChunks: {
          groups: [
            // [\\/] acepta separadores de Linux (/) y de Windows (\)
            { name: 'firebase', test: /node_modules[\\/]@?firebase/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  // Vitest reutiliza esta misma config (plugins, alias), así los tests compilan igual que la app.
  test: {
    environment: 'jsdom', // DOM simulado: localStorage, document, eventos
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
