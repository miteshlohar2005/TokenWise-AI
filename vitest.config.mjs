import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    coverage: {
      enabled: true,
      provider: 'v8',
      reportsDirectory: './coverage',
    },
    resolver: 'vitest-relative-nodes/resolver',
  },
  plugins: [
    tsconfigPaths(),
  ],
})