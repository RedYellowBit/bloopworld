import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { releasePages, headers } from './release'

export default defineConfig({
  plugins: [react(), tailwindcss(), releasePages()],
  preview: { headers },
  build: { rollupOptions: { input: ['index.html', 'about/index.html'] } },
  worker: { format: 'es' },
})
