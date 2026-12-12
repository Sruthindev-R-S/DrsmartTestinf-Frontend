import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] })
    ],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_SERVER_URL || 'https://drsmarttesting.onrender.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
        '/users': {
          target: env.VITE_API_SERVER_URL || 'https://drsmarttesting.onrender.com',
          changeOrigin: true,
        },
        '/client': {
          target: env.VITE_API_SERVER_URL || 'https://drsmarttesting.onrender.com',
          changeOrigin: true,
        },
      },
    },
  }
})
