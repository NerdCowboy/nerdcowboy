import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { onRelayout, trackWidth } from './dom'

// A call counter; plain, since the lint config rejects every spelling of
// "mock was called exactly once".
const counter = (): { count: () => number; fn: () => void } => {
  let calls = 0
  return {
    count: () => calls,
    fn: (): void => {
      calls += 1
    },
  }
}

describe('trackWidth', () => {
  it('caches clientWidth and refreshes it on resize', () => {
    onTestFinished(() => {
      vi.unstubAllGlobals()
    })
    const observers: Array<FakeResizeObserver> = []
    class FakeResizeObserver {
      public disconnects = counter()

      public fire: () => void

      public observe = vi.fn<() => void>()

      public disconnect = (): void => {
        this.disconnects.fn()
      }

      public constructor(onResize: () => void) {
        this.fire = onResize
        observers.push(this)
      }
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const fake = { clientWidth: 320 }
    vi.stubGlobal('document', { createElement: () => fake })

    const tracker = trackWidth(document.createElement('div'))
    expect(tracker.width()).toBe(320)
    fake.clientWidth = 480
    expect(tracker.width()).toBe(320)
    const [observer] = observers
    observer.fire()
    expect(tracker.width()).toBe(480)
    tracker.stop()
    expect(observer.disconnects.count()).toBe(1)
  })
})

describe('onRelayout', () => {
  it('lays out once fonts load, then once per burst of resizes', async () => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    })
    const listen = vi.fn<(type: string, listener: () => void) => void>()
    vi.stubGlobal('addEventListener', listen)
    vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } })
    const layout = counter()
    onRelayout(layout.fn)
    await vi.waitFor(() => {
      expect(layout.count()).toBe(1)
    })

    const [[type, resize]] = listen.mock.calls
    expect(type).toBe('resize')
    resize()
    resize()
    vi.advanceTimersByTime(100)
    resize()
    vi.advanceTimersByTime(149)
    expect(layout.count()).toBe(1)
    vi.advanceTimersByTime(1)
    expect(layout.count()).toBe(2)
  })
})
