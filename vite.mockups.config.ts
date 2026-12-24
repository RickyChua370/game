import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Design-direction mockups. Builds into dist/mockups so GitHub Pages serves them at /game/mockups/.
export default defineConfig({
  root: 'mockups',
  base: './',
  plugins: [react()],
  build: { outDir: '../dist/mockups', emptyOutDir: true },
})
