import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': resolve('src')
      }
    },
    build: {
      outDir: 'dist-web',
      rollupOptions: {
        input: resolve('index.html')
      }
    },
    define: {
      'import.meta.env.VITE_PLATFORM': JSON.stringify(env.VITE_PLATFORM || 'web')
    }
  }
})
