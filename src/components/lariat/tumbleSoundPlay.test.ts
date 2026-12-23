// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { playHorseGallop, playTumbleLanding, windUp } from './tumbleSound'

type Spy = ReturnType<typeof vi.fn<(...args: Array<number>) => void>>

const spy = (): Spy => vi.fn<(...args: Array<number>) => void>()

interface FakeParam {
  linearRampToValueAtTime: Spy
  setTargetAtTime: Spy
  setValueAtTime: Spy
  value: number
}

interface FakeNode {
  buffer: { duration: number } | null
  connect: ReturnType<typeof vi.fn<(next: FakeNode) => FakeNode>>
  frequency: FakeParam
  gain: FakeParam
  kind: string
  pan: FakeParam
  playbackRate: FakeParam
  start: Spy
  stop: Spy
  type: string
}

const param = (): FakeParam => ({
  linearRampToValueAtTime: spy(),
  setTargetAtTime: spy(),
  setValueAtTime: spy(),
  value: 1,
})

const node = (kind: string): FakeNode => ({
  buffer: null,
  connect: vi.fn<(next: FakeNode) => FakeNode>((next) => next),
  frequency: param(),
  gain: param(),
  kind,
  pan: param(),
  playbackRate: param(),
  start: spy(),
  stop: spy(),
  type: '',
})

const NOW = 10
const nodes: Array<FakeNode> = []
const decode = vi.fn<() => Promise<{ duration: number }>>()

class FakeAudioContext {
  public readonly currentTime = NOW
  public readonly decodeAudioData = decode
  public readonly destination = node('destination')
  public readonly state = 'running'
  private readonly created = nodes

  public createBiquadFilter(): FakeNode {
    return this.add('filter')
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

  public createStereoPanner(): FakeNode {
    return this.add('panner')
  }

  private add(kind: string): FakeNode {
    const made = node(kind)
    this.created.push(made)
    return made
  }
}

const flush = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0)
}

const okFetch = async (): Promise<Pick<Response, 'arrayBuffer' | 'ok'>> =>
  await Promise.resolve({
    arrayBuffer: async () => await Promise.resolve(new ArrayBuffer(8)),
    ok: true,
  })

interface Sound {
  playHorseGallop: typeof playHorseGallop
  playTumbleLanding: typeof playTumbleLanding
  windUp: typeof windUp
}

// A fresh module per test, since the sound state is module-wide.
const setup = async (
  active: boolean
): Promise<{
  activation: { hasBeenActive: boolean }
  fetchMock: ReturnType<typeof vi.fn<typeof okFetch>>
  sound: Sound
}> => {
  onTestFinished(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  nodes.length = 0
  decode.mockReset().mockResolvedValue({ duration: 6 })
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  const fetchMock = vi.fn<typeof okFetch>(okFetch)
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('AudioContext', FakeAudioContext)
  const activation = { hasBeenActive: active }
  vi.stubGlobal('navigator', { userActivation: activation })
  vi.resetModules()
  const sound = await import('./tumbleSound')
  return { activation, fetchMock, sound }
}

const nodesOf = (kind: string): Array<FakeNode> =>
  nodes.filter((created) => created.kind === kind)

const only = (kind: string): FakeNode => {
  const [found] = nodesOf(kind)
  return found
}

describe('playback before the visitor is active', () => {
  it('plays nothing and loads nothing', async () => {
    const { fetchMock, sound } = await setup(false)
    sound.windUp()
    sound.playTumbleLanding(1)
    sound.playHorseGallop(3)
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(nodes).toHaveLength(0)
  })
})

describe('playTumbleLanding', () => {
  it('plays one panned brush hit from the sprite', async () => {
    const { sound } = await setup(true)
    sound.playTumbleLanding(0.5, 2)
    await flush()
    expect(only('source').start).toHaveBeenCalledExactlyOnceWith(NOW, 3, 0.66)
    expect(only('source').playbackRate.value).toBeCloseTo(1)
    expect(only('filter')).toMatchObject({
      frequency: { value: 7000 },
      type: 'lowpass',
    })
    expect(only('gain').gain.value).toBeCloseTo(0.46)
    expect(only('panner').pan.value).toBeCloseTo(0.7)
  })

  it('caps the strength and centres a hit by default', async () => {
    const { sound } = await setup(true)
    sound.playTumbleLanding(3)
    await flush()
    expect(only('gain').gain.value).toBeCloseTo(0.8)
    expect(only('panner').pan.value).toBe(0)
  })

  it('decodes the hits once and reuses them', async () => {
    const { fetchMock, sound } = await setup(true)
    sound.playTumbleLanding(1)
    await flush()
    sound.playTumbleLanding(1)
    await flush()
    expect(nodesOf('source')).toHaveLength(2)
    expect(decode).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('picks up the wind when the first click lands mid-roll', async () => {
    const { activation, sound } = await setup(false)
    sound.windUp()
    activation.hasBeenActive = true
    sound.playTumbleLanding(1)
    await flush()
    expect(nodesOf('lfo')).toHaveLength(1)
    expect(nodesOf('source')).toHaveLength(2)
  })

  it('skips a hit that fails to decode', async () => {
    const { sound } = await setup(true)
    decode.mockRejectedValue(new Error('bad audio'))
    sound.playTumbleLanding(1)
    await flush()
    expect(nodesOf('source')).toHaveLength(0)
  })
})

describe('playHorseGallop', () => {
  it('swells in, holds, and fades out over the ride', async () => {
    const { sound } = await setup(true)
    sound.playHorseGallop(3.4)
    await flush()
    const { gain } = only('gain')
    expect(gain.setValueAtTime.mock.calls).toStrictEqual([
      [0.001, NOW],
      [0.7, NOW + 2.8],
    ])
    expect(gain.linearRampToValueAtTime.mock.calls).toStrictEqual([
      [0.7, NOW + 0.35],
      [0.001, NOW + 3.4],
    ])
  })

  it('gallops left to right across the stereo field', async () => {
    const { sound } = await setup(true)
    sound.playHorseGallop(3.4)
    await flush()
    const { pan } = only('panner')
    expect(pan.setValueAtTime).toHaveBeenCalledWith(-0.85, NOW)
    expect(pan.linearRampToValueAtTime).toHaveBeenCalledWith(0.85, NOW + 3.4)
    expect(only('source').start).toHaveBeenCalledWith(NOW)
    expect(only('source').stop).toHaveBeenCalledWith(NOW + 3.5)
  })

  it('holds full volume for at least 0.4s on a short ride', async () => {
    const { sound } = await setup(true)
    sound.playHorseGallop(0.5)
    await flush()
    expect(only('gain').gain.setValueAtTime).toHaveBeenCalledWith(
      0.7,
      NOW + 0.4
    )
  })

  it('stays quiet if the gallop fails to load', async () => {
    const { fetchMock, sound } = await setup(true)
    fetchMock.mockResolvedValue({
      arrayBuffer: async () => await Promise.resolve(new ArrayBuffer(0)),
      ok: false,
    })
    sound.playHorseGallop(3)
    await flush()
    expect(nodesOf('source')).toHaveLength(0)
  })
})
