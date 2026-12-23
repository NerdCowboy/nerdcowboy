// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { windDown, windUp } from './tumbleSound'

type Spy = ReturnType<typeof vi.fn<(...args: Array<number>) => void>>

const spy = (): Spy => vi.fn<(...args: Array<number>) => void>()

interface FakeParam {
  cancelScheduledValues: Spy
  setTargetAtTime: Spy
  setValueAtTime: Spy
  value: number
}

interface FakeNode {
  buffer: { duration: number } | null
  connect: ReturnType<typeof vi.fn<(next: FakeNode) => FakeNode>>
  disconnect: Spy
  frequency: FakeParam
  gain: FakeParam
  kind: string
  loop: boolean
  loopEnd: number
  start: Spy
  stop: Spy
}

const param = (): FakeParam => ({
  cancelScheduledValues: spy(),
  setTargetAtTime: spy(),
  setValueAtTime: spy(),
  value: 1,
})

const node = (kind: string): FakeNode => ({
  buffer: null,
  connect: vi.fn<(next: FakeNode) => FakeNode>((next) => next),
  disconnect: spy(),
  frequency: param(),
  gain: param(),
  kind,
  loop: false,
  loopEnd: 0,
  start: spy(),
  stop: spy(),
})

const NOW = 10
const contexts: Array<FakeAudioContext> = []
const audio = {
  decode: vi.fn<() => Promise<{ duration: number }>>(),
  resume: vi.fn<() => Promise<void>>(),
  suspend: vi.fn<() => Promise<void>>(),
}

class FakeAudioContext {
  public readonly currentTime = NOW
  public readonly decodeAudioData = audio.decode
  public readonly destination = node('destination')
  public readonly nodes: Array<FakeNode> = []
  public readonly resume = audio.resume
  public state = 'running'
  public readonly suspend = audio.suspend

  public constructor() {
    contexts.push(this)
  }

  public createBufferSource(): FakeNode {
    return this.add('source')
  }

  public createGain(): FakeNode {
    return this.add('gain')
  }

  public createOscillator(): FakeNode {
    return this.add('lfo')
  }

  private add(kind: string): FakeNode {
    const created = node(kind)
    this.nodes.push(created)
    return created
  }
}

// Lets every pending fetch and decode settle.
const flush = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0)
}

const okFetch = async (): Promise<Pick<Response, 'arrayBuffer' | 'ok'>> =>
  await Promise.resolve({
    arrayBuffer: async () => await Promise.resolve(new ArrayBuffer(8)),
    ok: true,
  })

// A fresh module per test, since the sound state is module-wide.
const setup = async (): Promise<{
  fetchMock: ReturnType<typeof vi.fn<typeof okFetch>>
  gesture: () => void
  page: EventTarget
  sound: { windDown: typeof windDown; windUp: typeof windUp }
}> => {
  onTestFinished(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  contexts.length = 0
  audio.decode.mockReset().mockResolvedValue({ duration: 12 })
  audio.resume.mockReset().mockResolvedValue()
  audio.suspend.mockReset().mockResolvedValue()
  const fetchMock = vi.fn<typeof okFetch>(okFetch)
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('AudioContext', FakeAudioContext)
  const page = new EventTarget()
  vi.spyOn(document, 'addEventListener').mockImplementation(
    page.addEventListener.bind(page)
  )
  vi.resetModules()
  const sound = await import('./tumbleSound')
  return {
    fetchMock,
    gesture: (): void => {
      page.dispatchEvent(new Event('pointerdown'))
    },
    page,
    sound,
  }
}

const ctx = (): FakeAudioContext =>
  contexts[0] ?? expect.unreachable('no audio context')

const nodesOf = (kind: string): Array<FakeNode> =>
  ctx().nodes.filter((created) => created.kind === kind)

// The wind bed's master gain is the first gain created.
const master = (): FakeNode => nodesOf('gain')[0]

describe('wind before any interaction', () => {
  it('stays silent and loads nothing', async () => {
    const { fetchMock, sound } = await setup()
    sound.windUp()
    sound.windDown()
    vi.advanceTimersByTime(5000)
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(contexts).toHaveLength(0)
  })
})

describe('wind after a gesture', () => {
  it('prefetches both clips and fades a looping wind bed in', async () => {
    const { fetchMock, gesture, sound } = await setup()
    gesture()
    sound.windUp()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    await flush()
    const [source] = nodesOf('source')
    expect(source).toMatchObject({ loop: true, loopEnd: 10 })
    expect(master().connect).toHaveBeenCalledWith(ctx().destination)
    expect(master().gain.setTargetAtTime).toHaveBeenCalledWith(0.55, NOW, 0.35)
  })

  it('keeps one wind bed until the last weed is gone', async () => {
    const { gesture, sound } = await setup()
    gesture()
    sound.windUp()
    sound.windUp()
    await flush()
    sound.windDown()
    vi.advanceTimersByTime(1000)
    expect(nodesOf('source')).toHaveLength(1)
    expect(master().gain.setTargetAtTime).not.toHaveBeenCalledWith(0, NOW, 0.3)
    sound.windDown()
    vi.advanceTimersByTime(250)
    expect(master().gain.setTargetAtTime).toHaveBeenCalledWith(0, NOW, 0.3)
  })

  it('stops the loop and lfo, then disconnects once faded', async () => {
    const { gesture, sound } = await setup()
    gesture()
    sound.windUp()
    await flush()
    sound.windDown()
    vi.advanceTimersByTime(250)
    expect(nodesOf('source')[0].stop).toHaveBeenCalledWith(NOW + 2)
    expect(nodesOf('lfo')[0].stop).toHaveBeenCalledWith(NOW + 2)
    expect(master().disconnect).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2200)
    expect(master().disconnect).toHaveBeenCalledOnce()
  })

  it('holds the wind when a weed starts during the release', async () => {
    const { gesture, sound } = await setup()
    gesture()
    sound.windUp()
    await flush()
    sound.windDown()
    vi.advanceTimersByTime(200)
    sound.windUp()
    vi.advanceTimersByTime(1000)
    expect(master().gain.cancelScheduledValues).not.toHaveBeenCalled()
  })

  it('restarts the release when windDown repeats', async () => {
    const { gesture, sound } = await setup()
    gesture()
    sound.windUp()
    await flush()
    sound.windDown()
    vi.advanceTimersByTime(200)
    sound.windDown()
    vi.advanceTimersByTime(200)
    expect(master().gain.cancelScheduledValues).not.toHaveBeenCalled()
    vi.advanceTimersByTime(50)
    expect(master().gain.cancelScheduledValues).toHaveBeenCalledWith(NOW)
  })

  it('drops a wind bed whose weeds left before it loaded', async () => {
    const { gesture, sound } = await setup()
    const pending = Promise.withResolvers<{ duration: number }>()
    audio.decode.mockReturnValueOnce(pending.promise)
    gesture()
    sound.windUp()
    sound.windDown()
    vi.advanceTimersByTime(250)
    pending.resolve({ duration: 12 })
    await flush()
    expect(nodesOf('source')).toHaveLength(0)
  })

  it('stays quiet when the wind fails to load, and retries later', async () => {
    const { fetchMock, gesture, sound } = await setup()
    fetchMock.mockRejectedValue(new Error('offline'))
    gesture()
    sound.windUp()
    await flush()
    expect(nodesOf('source')).toHaveLength(0)
    sound.windDown()
    vi.advanceTimersByTime(250)
    fetchMock.mockImplementation(okFetch)
    sound.windUp()
    await flush()
    expect(nodesOf('source')).toHaveLength(1)
  })
})

describe('audio context', () => {
  it('suspends in a background tab and resumes when shown', async () => {
    const { gesture, page, sound } = await setup()
    gesture()
    sound.windUp()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    page.dispatchEvent(new Event('visibilitychange'))
    expect(audio.suspend).toHaveBeenCalledOnce()
    hidden.mockReturnValue(false)
    page.dispatchEvent(new Event('visibilitychange'))
    expect(audio.resume).toHaveBeenCalledOnce()
  })

  it('ignores a context that refuses to suspend or resume', async () => {
    const { gesture, page, sound } = await setup()
    audio.suspend.mockRejectedValue(new Error('closed'))
    audio.resume.mockRejectedValue(new Error('closed'))
    gesture()
    sound.windUp()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    page.dispatchEvent(new Event('visibilitychange'))
    hidden.mockReturnValue(false)
    page.dispatchEvent(new Event('visibilitychange'))
    ctx().state = 'suspended'
    sound.windDown()
    vi.advanceTimersByTime(250)
    await flush()
    expect(audio.resume).toHaveBeenCalledTimes(2)
  })

  it('wakes a suspended context only in a visible tab', async () => {
    const { gesture, sound } = await setup()
    gesture()
    sound.windUp()
    ctx().state = 'suspended'
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    sound.windDown()
    vi.advanceTimersByTime(250)
    expect(audio.resume).not.toHaveBeenCalled()
    hidden.mockReturnValue(false)
    sound.windUp()
    expect(audio.resume).toHaveBeenCalledOnce()
  })
})
