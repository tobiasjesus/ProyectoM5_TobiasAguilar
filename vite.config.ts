/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Vitest reutiliza esta misma config (plugins, alias), así los tests compilan igual que la app.
  test: {
    environment: 'jsdom', // DOM simulado: localStorage, document, eventos
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
