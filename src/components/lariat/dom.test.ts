import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { onRelayout, trackWidth } from './dom'

describe('trackWidth', () => {
  it('caches clientWidth and refreshes it on resize', () => {
    onTestFinished(() => {
      vi.unstubAllGlobals()
    })
    const observers: Array<FakeResizeObserver> = []
    class FakeResizeObserver {
      public disconnect = vi.fn<() => void>()

      public fire: () => void

      public observe = vi.fn<() => void>()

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
    expect(observer.disconnect).toHaveBeenCalledOnce()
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
    const layout = vi.fn<() => void>()
    onRelayout(layout)
    await vi.waitFor(() => {
      expect(layout).toHaveBeenCalledOnce()
    })

    const [[type, resize]] = listen.mock.calls
    expect(type).toBe('resize')
    resize()
    resize()
    vi.advanceTimersByTime(100)
    resize()
    vi.advanceTimersByTime(149)
    expect(layout).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(1)
    expect(layout).toHaveBeenCalledTimes(2)
  })

  it('skips the font-load layout if fonts fail, but still tracks resizes', async () => {
    vi.useFakeTimers()
    onTestFinished(() => {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    })
    const listen = vi.fn<(type: string, listener: () => void) => void>()
    vi.stubGlobal('addEventListener', listen)
    const ready = Promise.reject(new Error('font blocked'))
    vi.stubGlobal('document', { fonts: { ready } })
    const layout = vi.fn<() => void>()
    onRelayout(layout)
    await expect(ready).rejects.toThrow('font blocked')
    await Promise.resolve()
    expect(layout).not.toHaveBeenCalled()

    const [[, resize]] = listen.mock.calls
    resize()
    vi.advanceTimersByTime(150)
    expect(layout).toHaveBeenCalledOnce()
  })
})
