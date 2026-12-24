import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import type { Clip } from './tumbleSound'
import { bytesFor, decode, nextSlot } from './tumbleSound'

interface FakeResponse {
  arrayBuffer?: () => Promise<ArrayBuffer>
  ok: boolean
  status: number
}

const clipFor = (src: string): Clip => ({ buffer: null, bytes: null, src })

const okResponse = (): FakeResponse => ({
  arrayBuffer: async () => await Promise.resolve(new ArrayBuffer(8)),
  ok: true,
  status: 200,
})

const stubFetch = (): ReturnType<typeof vi.fn<() => Promise<FakeResponse>>> => {
  const fetchMock = vi.fn<() => Promise<FakeResponse>>(
    async () => await Promise.resolve(okResponse())
  )
  vi.stubGlobal('fetch', fetchMock)
  onTestFinished(() => {
    vi.unstubAllGlobals()
  })
  return fetchMock
}

// Fails every decode, recording what it was handed.
const failingAudio = (
  decoded: Array<ArrayBuffer>
): Pick<AudioContext, 'decodeAudioData'> => ({
  decodeAudioData: async (data: ArrayBuffer): Promise<AudioBuffer> => {
    decoded.push(data)
    return await Promise.reject(new Error('bad audio'))
  },
})

describe('nextSlot', () => {
  it('never plays the same hit twice in a row', () => {
    const random = vi.spyOn(Math, 'random')
    onTestFinished(() => {
      random.mockRestore()
    })
    for (const value of [0, 0, 0.5, 0.5, 0.99, 0.99, 0.2, 0.2]) {
      random.mockReturnValueOnce(value)
    }
    const slots = Array.from({ length: 8 }, () => nextSlot())
    const repeats = slots.filter((slot, i) => slot === slots[i - 1])
    expect(repeats).toStrictEqual([])
    expect(Math.min(...slots)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...slots)).toBeLessThan(8)
  })
})

describe('audio loading', () => {
  it('rejects an HTTP error and refetches on the next try', async () => {
    const fetchMock = stubFetch()
    fetchMock.mockResolvedValueOnce({ ok: false, status: 404 })
    const clip = clipFor('/wind.m4a')

    await expect(bytesFor(clip)).rejects.toThrow('404')
    expect(clip.bytes).toBeNull()
    const bytes = await bytesFor(clip)
    expect(bytes.byteLength).toBe(8)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('decodes a copy, since decoding detaches the buffer', async () => {
    stubFetch()
    const decoded: Array<ArrayBuffer> = []
    const clip = clipFor('/hits.m4a')
    const original = await bytesFor(clip)

    await expect(decode(clip, failingAudio(decoded))).rejects.toThrow(
      'bad audio'
    )
    expect(decoded[0]).not.toBe(original)
    expect(decoded[0].byteLength).toBe(original.byteLength)
  })

  it('refetches after a failed decode', async () => {
    const fetchMock = stubFetch()
    const audio = failingAudio([])
    const clip = clipFor('/gallop.m4a')

    await expect(decode(clip, audio)).rejects.toThrow('bad audio')
    expect(clip.buffer).toBeNull()
    expect(clip.bytes).toBeNull()
    await expect(decode(clip, audio)).rejects.toThrow('bad audio')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('keeps a newer request when a stale one fails', async () => {
    const fetchMock = stubFetch()
    const stale = Promise.withResolvers<FakeResponse>()
    fetchMock.mockReturnValueOnce(stale.promise)
    const clip = clipFor('/wind.m4a')
    const first = bytesFor(clip)
    clip.bytes = null
    await bytesFor(clip)
    stale.reject(new Error('offline'))
    await expect(first).rejects.toThrow('offline')
    expect(clip.bytes).not.toBeNull()
    await bytesFor(clip)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('keeps a newer decode when a stale one fails', async () => {
    stubFetch()
    const stale = Promise.withResolvers<AudioBuffer>()
    const staleDecode = vi.fn<() => Promise<AudioBuffer>>(
      async () => await stale.promise
    )
    const clip = clipFor('/hits.m4a')
    const first = decode(clip, { decodeAudioData: staleDecode })
    await vi.waitFor(() => {
      expect(staleDecode).toHaveBeenCalledOnce()
    })
    clip.buffer = null
    clip.bytes = null
    const newer = Promise.withResolvers<AudioBuffer>()
    const second = decode(clip, {
      decodeAudioData: async () => await newer.promise,
    })
    stale.reject(new Error('bad audio'))
    await expect(first).rejects.toThrow('bad audio')
    expect(clip.buffer).not.toBeNull()
    expect(clip.bytes).not.toBeNull()
    newer.reject(new Error('done'))
    await expect(second).rejects.toThrow('done')
  })
})
