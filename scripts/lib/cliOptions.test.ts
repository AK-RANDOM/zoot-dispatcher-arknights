import { expect, it } from 'vitest'
import { resolve } from 'node:path'
import { cliOptions } from './cliOptions'

it('preserves defaults, paths with spaces and first occurrence priority', () => {
  const { option, requiredPath } = cliOptions([
    '--kind',
    'avatar',
    '--kind',
    'portrait',
    '--store',
    'test data',
  ])
  expect(option('--kind')).toBe('avatar')
  expect(option('--other')).toBeUndefined()
  expect(option('--other', 'all')).toBe('all')
  expect(requiredPath('--store')).toBe(resolve('test data'))
})
it('rejects a missing required path or an explicit flag missing its value', () => {
  expect(() => cliOptions([]).requiredPath('--store')).toThrow('--store needs a path')
  for (const args of [['--cache'], ['--cache', ''], ['--cache', '--kind', 'all']]) {
    expect(() => cliOptions(args).option('--cache', 'default')).toThrow('--cache needs a value')
  }
})
