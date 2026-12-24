import { describe, expect, it } from 'vite-plus/test'

import { codePenEmbedUrl, codePenTitle } from './codePen'

describe('codepen helpers', () => {
  it('builds an encoded embed URL', () => {
    expect(codePenEmbedUrl('a b')).toBe(
      'https://codepen.io/NerdCowboy/embed/a%20b?default-tab=result'
    )
  })

  it('prefers a given title and falls back to the pen id', () => {
    expect(codePenTitle('abc', 'Slide demo')).toBe('Slide demo')
    expect(codePenTitle('abc', '  ')).toBe('CodePen abc')
    expect(codePenTitle('abc')).toBe('CodePen abc')
  })
})
