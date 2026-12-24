import { describe, expect, it, vi } from 'vite-plus/test'

import type { MatchGroups } from './replaceMatches'

import { replaceMatches } from './replaceMatches'

describe('replace matches', () => {
  it('replaces each match using its named groups', () => {
    expect(
      replaceMatches('a=1, b=2', /(?<key>\w)=(?<value>\d)/gu, (groups) =>
        [groups.value, groups.key].join(':')
      )
    ).toBe('1:a, 2:b')
  })

  it('passes empty groups when the pattern has none', () => {
    const replacer = vi.fn<(groups: MatchGroups) => string>(() => '#')
    expect(replaceMatches('x1y2', /\d/gu, replacer)).toBe('x#y#')
    expect(replacer).toHaveBeenNthCalledWith(1, {})
  })

  it('returns the input unchanged when nothing matches', () => {
    expect(replaceMatches('plain', /\d/gu, () => '#')).toBe('plain')
  })
})
