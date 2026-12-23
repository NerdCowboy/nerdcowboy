import { describe, expect, it, vi } from 'vite-plus/test'

import { isNight } from './nightSky'

// Months are zero-based: 11 is December, 5 is June, 2 is March.
const at = (month: number, day: number, time: string): Date => {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(2026, month, day, hours, minutes)
}

// Pinned to a zone with daylight saving so results don't depend on the runner.
const inDenver = (check: () => void): void => {
  vi.stubEnv('TZ', 'America/Denver')
  try {
    check()
  } finally {
    vi.unstubAllEnvs()
  }
}

describe('isNight in December', () => {
  it('turns night at the 5:18pm sunset minute', () => {
    inDenver(() => {
      expect(isNight(at(11, 21, '17:17'))).toBe(false)
      expect(isNight(at(11, 21, '17:18'))).toBe(true)
    })
  })

  it('turns day at the 7:30am sunrise minute', () => {
    inDenver(() => {
      expect(isNight(at(11, 21, '07:29'))).toBe(true)
      expect(isNight(at(11, 21, '07:30'))).toBe(false)
    })
  })

  it('is day at noon and night at midnight', () => {
    inDenver(() => {
      expect(isNight(at(11, 21, '12:00'))).toBe(false)
      expect(isNight(at(11, 21, '00:00'))).toBe(true)
    })
  })
})

describe('isNight in June', () => {
  it('turns night at the 7:42pm sunset minute', () => {
    inDenver(() => {
      expect(isNight(at(5, 21, '19:41'))).toBe(false)
      expect(isNight(at(5, 21, '19:42'))).toBe(true)
    })
  })

  it('turns day after the 5:18am sunrise minute', () => {
    inDenver(() => {
      expect(isNight(at(5, 21, '05:18'))).toBe(true)
      expect(isNight(at(5, 21, '05:19'))).toBe(false)
    })
  })
})

describe('isNight on a daylight-saving day', () => {
  // Clocks spring forward on 8 March 2026 in Denver.
  it('keeps the day of year, so boundaries match the seasonal curve', () => {
    inDenver(() => {
      expect(isNight(at(2, 8, '06:40'))).toBe(true)
      expect(isNight(at(2, 8, '06:41'))).toBe(false)
      expect(isNight(at(2, 8, '18:12'))).toBe(false)
      expect(isNight(at(2, 8, '18:13'))).toBe(true)
    })
  })
})
