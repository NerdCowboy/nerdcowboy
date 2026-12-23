import { describe, expect, it } from 'vite-plus/test'

import {
  formatPostDate,
  pickNextPost,
  sortByDateDesc,
  splitTags,
} from './posts'

const post = (
  id: string,
  date: string
): { data: { date: Date }; id: string } => ({
  data: { date: new Date(date) },
  id,
})

const ids = (entries: ReadonlyArray<{ id: string }>): Array<string> =>
  entries.map((entry) => entry.id)

const sorted = sortByDateDesc([
  post('middle', '2021-06-01T12:00:00'),
  post('oldest', '2020-01-01T12:00:00'),
  post('newest', '2022-03-02T12:00:00'),
])

describe('blog post ordering', () => {
  it('sorts newest first without mutating the input', () => {
    const input = [post('a', '2020-01-01'), post('b', '2022-01-01')]
    expect(sortByDateDesc(input).map((entry) => entry.id)).toStrictEqual([
      'b',
      'a',
    ])
    expect(input.map((entry) => entry.id)).toStrictEqual(['a', 'b'])
  })

  it('breaks same-date ties by id regardless of input order', () => {
    const forward = [post('b', '2021-01-01'), post('a', '2021-01-01')]
    const backward = forward.toReversed()
    expect(ids(sortByDateDesc(forward))).toStrictEqual(['a', 'b'])
    expect(ids(sortByDateDesc(backward))).toStrictEqual(['a', 'b'])
  })
})

describe('next post selection', () => {
  it('points to the next older post', () => {
    expect(pickNextPost(sorted, 'newest')).toMatchObject({
      entry: { id: 'middle' },
      label: 'Next post',
      position: 2,
    })
  })

  it('points back to the newer post from the oldest one', () => {
    expect(pickNextPost(sorted, 'oldest')).toMatchObject({
      entry: { id: 'middle' },
      label: 'Newer post',
      position: 2,
    })
  })

  it('returns null for a lone post or an unknown id', () => {
    expect(pickNextPost([post('only', '2020-01-01')], 'only')).toBeNull()
    expect(pickNextPost(sorted, 'missing')).toBeNull()
  })
})

describe('post helpers', () => {
  it('formats dates in long US form', () => {
    expect(formatPostDate(new Date(2022, 2, 2))).toBe('March 2, 2022')
  })

  it('splits comma-separated tags', () => {
    expect(splitTags('ux, design ,,')).toStrictEqual(['ux', 'design'])
    expect(splitTags(null)).toStrictEqual([])
  })
})
