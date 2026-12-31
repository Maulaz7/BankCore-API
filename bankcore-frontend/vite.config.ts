import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  resolve: {
    // Reads the "@/*" alias from tsconfig.app.json
    tsconfigPaths: true,
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change less often than the app: after a release, returning
        // customers download only the app code. Splitting by page was slower.
        codeSplitting: { groups: [{ name: 'vendor', test: /node_modules/ }] },
      },
    },
  },
  server: {
    // Same origin in development, so the Java API needs no CORS setup
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
