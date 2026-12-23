import test from 'node:test'
import assert from 'node:assert'
import { fmt } from '../src/utils/formatters.js'

// UNIT-14
test('meetwaarde wordt getoond met 1 decimaal en een komma', () => {
  assert.strictEqual(fmt(21.456, 1), '21,5')
})
