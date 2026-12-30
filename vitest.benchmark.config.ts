import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/shared/squad/randomizer.bench.ts'],
  },
})
