import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')

  // Fail the build, not the live site, when the API address is missing.
  if (command === 'build' && !env.VITE_API_URL) {
    throw new Error('VITE_API_URL is not set. See .env.example.')
  }

  return {
    plugins: [react()],
  }
})
