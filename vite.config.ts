import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig(({ mode }) => {
  const standalone = mode === 'portable'
  return {
    base: standalone ? './' : '/Crypt-of-the-abyss/',
    plugins: [react(), tailwind(), ...(standalone ? [viteSingleFile()] : [])],
    build: {
      outDir: standalone ? 'portable' : 'dist',
      target: 'es2022',
      rollupOptions: standalone
        ? {}
        : {
            output: {
              manualChunks(id) {
                if (id.includes('/src/engine/') || id.includes('/src/content/')) return 'rules'
                if (/renderer\/(heroes|enemies|materials|sprites|townsfolk|tavern)\.js/.test(id)) return 'art'
                if (id.includes('/node_modules/three/build/')) return 'three'
                if (id.includes('/node_modules/gsap/')) return 'gsap'
              },
            },
          },
    },
  }
})
