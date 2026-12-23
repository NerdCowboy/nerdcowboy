import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { initNightSky, isNight } from './nightSky'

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

const MINUTE = 60_000

// Starts watching the sky at a December time in Denver, with fake clocks.
const watchSky = (
  time: string
): {
  doc: EventTarget & { hidden: boolean }
  toggle: ReturnType<typeof vi.fn<(name: string, force?: boolean) => boolean>>
} => {
  vi.stubEnv('TZ', 'America/Denver')
  vi.useFakeTimers()
  vi.setSystemTime(at(11, 21, time))
  const doc = Object.assign(new EventTarget(), { hidden: false })
  vi.stubGlobal('document', doc)
  onTestFinished(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
  const toggle = vi.fn<(name: string, force?: boolean) => boolean>(() => true)
  initNightSky({ classList: { toggle } })
  return { doc, toggle }
}

describe('initNightSky', () => {
  it('marks the footer by day or night right away', () => {
    const { toggle } = watchSky('17:00')
    expect(toggle).toHaveBeenCalledExactlyOnceWith('is-night', false)
  })

  it('re-checks every five minutes, so stars come out at sundown', () => {
    const { toggle } = watchSky('17:10')
    vi.advanceTimersByTime(5 * MINUTE - 1)
    expect(toggle).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(1)
    expect(toggle).toHaveBeenLastCalledWith('is-night', false)
    vi.advanceTimersByTime(5 * MINUTE)
    expect(toggle).toHaveBeenCalledTimes(3)
    expect(toggle).toHaveBeenLastCalledWith('is-night', true)
  })

  it('stops the timer while the tab is hidden and catches up on return', () => {
    const { doc, toggle } = watchSky('17:00')
    doc.hidden = true
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(toggle).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(60 * MINUTE)
    expect(toggle).toHaveBeenCalledTimes(2)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    expect(toggle).toHaveBeenLastCalledWith('is-night', true)
    vi.advanceTimersByTime(5 * MINUTE)
    expect(toggle).toHaveBeenCalledTimes(4)
  })

  it('keeps a single timer when shown twice in a row', () => {
    const { doc, toggle } = watchSky('12:00')
    doc.dispatchEvent(new Event('visibilitychange'))
    toggle.mockClear()
    vi.advanceTimersByTime(5 * MINUTE)
    expect(toggle).toHaveBeenCalledOnce()
  })
})
