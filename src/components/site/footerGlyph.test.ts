import { describe, expect, it } from 'vite-plus/test'

import { glyphFor } from './footerGlyph'

describe('glyphFor', () => {
  it('maps LinkedIn to its lowercase glyph', () => {
    expect(glyphFor('LinkedIn')).toBe('linkedin')
  })

  it('passes other labels through', () => {
    expect(glyphFor('GitHub')).toBe('GitHub')
    expect(glyphFor('X')).toBe('X')
    expect(glyphFor('source')).toBe('source')
  })
})
