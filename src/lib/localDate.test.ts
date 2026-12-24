import { describe, expect, it } from 'vite-plus/test'

import { formatLocalIsoDate, parseLocalDate } from './localDate'

describe('local date formatting', () => {
  it('formats the local calendar day as YYYY-MM-DD', () => {
    expect(formatLocalIsoDate(new Date(2022, 2, 2))).toBe('2022-03-02')
    expect(formatLocalIsoDate(new Date(2026, 11, 22, 23, 59))).toBe(
      '2026-12-22'
    )
  })
})

describe('local date parsing', () => {
  it('reads YYYY-MM-DD as a local calendar date', () => {
    const date = parseLocalDate('2022-03-02')
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toStrictEqual(
      [2022, 2, 2]
    )
    expect(date.getHours()).toBe(0)
  })

  it('uses only the calendar part of an ISO timestamp', () => {
    const date = parseLocalDate('2026-12-22T00:00:00.000Z')
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toStrictEqual(
      [2026, 11, 22]
    )
  })

  it('falls back to Date parsing for other formats', () => {
    expect(parseLocalDate('March 2, 2022 10:00').getDate()).toBe(2)
  })

  it('throws on impossible or unparseable dates', () => {
    expect(() => parseLocalDate('2022-02-30')).toThrow(RangeError)
    expect(() => parseLocalDate('someday')).toThrow(RangeError)
  })
})
