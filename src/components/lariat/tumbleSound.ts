// Tumbleweed audio from Felix Blume's CC0 field recordings of tumbleweeds rolling
// across a Texas road (freesound.org/s/666247, freesound.org/s/666248): dry brush
// hits on each landing, over a wind bed that swells while any weed is rolling.
// Browsers only allow audio after the visitor has interacted with the page, so
// anything before that stays silent instead of logging autoplay warnings.
import desertWindSrc from '../../media/audio/desert-wind.m4a'
import horseGallopSrc from '../../media/audio/horse-gallop.m4a'
import tumbleweedHitsSrc from '../../media/audio/tumbleweed-hits.m4a'
import { clamp } from './math'

// The hits file is a sprite: one brush impact every 0.75s, each peaking 30ms in.
const HIT_SLOT = 0.75
const HIT_COUNT = 8
const HIT_LENGTH = 0.66
// AAC adds a few ms of padding after the wind's seamless 10s loop; skip it.
const WIND_LOOP = 10
const WIND_LEVEL = 0.55
const WIND_RELEASE_MS = 250

export interface Clip {
  buffer: Promise<AudioBuffer> | null
  bytes: Promise<ArrayBuffer> | null
  src: string
}

interface Wind {
  gain: GainNode
  sources: Array<AudioScheduledSourceNode>
}

interface SoundState {
  ctx: AudioContext | null
  lastHit: number
  releaseTimer: ReturnType<typeof setTimeout> | null
  rolling: number
  wind: Wind | null
}

const hits: Clip = { buffer: null, bytes: null, src: tumbleweedHitsSrc }
const horseClip: Clip = { buffer: null, bytes: null, src: horseGallopSrc }
const windClip: Clip = { buffer: null, bytes: null, src: desertWindSrc }
const state: SoundState = {
  ctx: null,
  lastHit: -1,
  releaseTimer: null,
  rolling: 0,
  wind: null,
}

// Browsers without userActivation get a gesture flag instead, so no context is
// created (and warned about) before the visitor has interacted.
const gesture = { seen: false }
if ('document' in globalThis && !('userActivation' in navigator)) {
  const markGesture = (): void => {
    gesture.seen = true
  }
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, markGesture, { capture: true, once: true })
  }
}

const canPlay = (): boolean => {
  if (!('userActivation' in navigator)) {
    return gesture.seen
  }
  return navigator.userActivation.hasBeenActive
}

const getContext = (): AudioContext => {
  if (state.ctx === null) {
    const audio = new AudioContext()
    // Rolls freeze in background tabs (no animation frames), so the wind must too.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        audio.suspend().catch(() => null)
      } else {
        audio.resume().catch(() => null)
      }
    })
    state.ctx = audio
  }
  if (state.ctx.state === 'suspended' && !document.hidden) {
    state.ctx.resume().catch(() => null)
  }
  return state.ctx
}

const loadBytes = async (src: string): Promise<ArrayBuffer> => {
  const res = await fetch(src)
  if (!res.ok) {
    throw new Error(`Audio request failed (${res.status}): ${src}`)
  }
  return await res.arrayBuffer()
}

// decodeAudioData detaches the buffer it's given, so it gets a copy.
const decodeBytes = async (
  bytes: Promise<ArrayBuffer>,
  audio: Pick<AudioContext, 'decodeAudioData'>
): Promise<AudioBuffer> =>
  await audio.decodeAudioData(structuredClone(await bytes))

// A failed request is forgotten, so the next play retries instead of reusing it.
export const bytesFor = async (clip: Clip): Promise<ArrayBuffer> => {
  if (clip.bytes === null) {
    const bytes = loadBytes(clip.src)
    clip.bytes = bytes
    bytes.catch(() => {
      if (clip.bytes === bytes) {
        clip.bytes = null
      }
    })
  }
  return await clip.bytes
}

const prefetch = (clip: Clip): void => {
  bytesFor(clip).catch(() => null)
}

// A failed decode drops the fetched bytes too, so a retry starts from scratch.
export const decode = async (
  clip: Clip,
  audio: Pick<AudioContext, 'decodeAudioData'>
): Promise<AudioBuffer> => {
  if (clip.buffer === null) {
    const loading = bytesFor(clip)
    const { bytes } = clip
    const buffer = decodeBytes(loading, audio)
    clip.buffer = buffer
    buffer.catch(() => {
      if (clip.buffer === buffer) {
        clip.buffer = null
      }
      if (clip.bytes === bytes) {
        clip.bytes = null
      }
    })
  }
  return await clip.buffer
}

const fadeInWind = async (handle: Wind, audio: AudioContext): Promise<void> => {
  const buffer = await decode(windClip, audio)
  if (state.wind !== handle) {
    return
  }
  const now = audio.currentTime
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  source.loopEnd = Math.min(buffer.duration, WIND_LOOP)

  // A slow, irregular swell so the loop breathes in gusts instead of droning.
  const gust = audio.createGain()
  gust.gain.value = 0.8
  const lfo = audio.createOscillator()
  lfo.frequency.value = 0.07 + Math.random() * 0.05
  const depth = audio.createGain()
  depth.gain.value = 0.25
  lfo.connect(depth).connect(gust.gain)

  source.connect(gust).connect(handle.gain)
  source.start(now, Math.random() * source.loopEnd)
  lfo.start(now)
  handle.sources = [source, lfo]
  handle.gain.gain.setTargetAtTime(WIND_LEVEL, now, 0.35)
}

const startWind = (): void => {
  if (state.wind !== null || state.rolling === 0 || !canPlay()) {
    return
  }
  const audio = getContext()
  const gain = audio.createGain()
  gain.gain.value = 0
  gain.connect(audio.destination)
  const handle: Wind = { gain, sources: [] }
  state.wind = handle
  fadeInWind(handle, audio).catch(() => null)
}

const stopWind = (): void => {
  if (state.wind === null || state.rolling > 0) {
    return
  }
  const { gain, sources } = state.wind
  state.wind = null
  const now = getContext().currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(gain.gain.value, now)
  gain.gain.setTargetAtTime(0, now, 0.3)
  for (const source of sources) {
    source.stop(now + 2)
  }
  globalThis.setTimeout(() => {
    gain.disconnect()
  }, 2200)
}

// Call when a tumbleweed starts rolling; pair with windDown when it's gone.
export const windUp = (): void => {
  state.rolling += 1
  if (state.releaseTimer !== null) {
    globalThis.clearTimeout(state.releaseTimer)
    state.releaseTimer = null
  }
  if (canPlay()) {
    prefetch(windClip)
    prefetch(hits)
  }
  startWind()
}

export const windDown = (): void => {
  state.rolling = Math.max(0, state.rolling - 1)
  if (state.rolling > 0) {
    return
  }
  if (state.releaseTimer !== null) {
    globalThis.clearTimeout(state.releaseTimer)
  }
  state.releaseTimer = globalThis.setTimeout(stopWind, WIND_RELEASE_MS)
}

export const nextSlot = (): number => {
  let slot = Math.floor(Math.random() * HIT_COUNT)
  if (slot === state.lastHit) {
    slot = (slot + 1) % HIT_COUNT
  }
  state.lastHit = slot
  return slot
}

const playHit = async (level: number, pan: number): Promise<void> => {
  const audio = getContext()
  const slot = nextSlot()
  const buffer = await decode(hits, audio)
  const now = audio.currentTime
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = 0.88 + Math.random() * 0.24

  // Soft touches are duller and quieter; big bounces get the full crunch.
  const tone = audio.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 2500 + level * 9000
  const gain = audio.createGain()
  gain.gain.value = 0.12 + level * 0.68
  const panner = audio.createStereoPanner()
  panner.pan.value = clamp(pan, -1, 1) * 0.7

  source.connect(tone).connect(gain).connect(panner).connect(audio.destination)
  source.start(now, slot * HIT_SLOT, HIT_LENGTH)
}

export const playTumbleLanding = (strength: number, pan = 0): void => {
  if (!canPlay()) {
    return
  }
  // Picks up the wind if the visitor's first click landed mid-roll.
  startWind()
  playHit(Math.min(1, strength), pan).catch(() => null)
}

const runGallop = async (durationSec: number): Promise<void> => {
  const audio = getContext()
  const buffer = await decode(horseClip, audio)
  const now = audio.currentTime
  const source = audio.createBufferSource()
  source.buffer = buffer

  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.7, now + 0.35)
  gain.gain.setValueAtTime(0.7, now + Math.max(0.4, durationSec - 0.6))
  gain.gain.linearRampToValueAtTime(0.001, now + durationSec)

  const panner = audio.createStereoPanner()
  panner.pan.setValueAtTime(-0.85, now)
  panner.pan.linearRampToValueAtTime(0.85, now + durationSec)

  source.connect(gain).connect(panner).connect(audio.destination)
  source.start(now)
  source.stop(now + durationSec + 0.1)
}

export const playHorseGallop = (durationSec: number): void => {
  if (!canPlay()) {
    return
  }
  runGallop(durationSec).catch(() => null)
}
