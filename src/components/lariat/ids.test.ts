import { describe, expect, it } from 'vite-plus/test'

import { nextId } from './ids'

describe('nextId', () => {
  it('counts up from 1 for each prefix', () => {
    expect(nextId('test-seq')).toBe('test-seq-1')
    expect(nextId('test-seq')).toBe('test-seq-2')
    expect(nextId('test-seq')).toBe('test-seq-3')
  })

  it('keeps a separate counter per prefix', () => {
    expect(nextId('test-a')).toBe('test-a-1')
    expect(nextId('test-b')).toBe('test-b-1')
    expect(nextId('test-a')).toBe('test-a-2')
    expect(nextId('test-b')).toBe('test-b-2')
  })
})
