import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/shared/**/*.bench.ts'],
    fileParallelism: false,
  },
})
