// Cowbell hit times (seconds) in cowbell.m4a, measured from the recording.
const SONG_COWBELL_HITS = [
  0.065, 0.429, 0.853, 1.267, 1.696, 2.115, 2.569, 2.968, 3.392, 3.811, 4.27,
  4.669, 5.078, 5.507, 5.937, 6.336,
]

// currentTime updates coarsely, so interpolate with the frame clock between updates,
// and lead by the swing's time-to-peak so the peak lands on the hit.
const SWING_PEAK_LEAD = 0.065

interface Clips {
  hit: HTMLAudioElement
  song: HTMLAudioElement
}

type Timer = ReturnType<typeof setTimeout>

const clearTimer = (timer: Timer | null): void => {
  if (timer !== null) {
    globalThis.clearTimeout(timer)
  }
}

const bindCowbell = (cowbell: HTMLAnchorElement): void => {
  cowbell.dataset.cowbellBound = '1'

  const id = String(cowbell.dataset.cowbell)
  const voice = document.querySelector<HTMLAudioElement>(
    `audio[data-cowbell-audio="${id}"]`
  )
  const producer = document.querySelector<HTMLElement>(
    `[data-cowbell-producer="${id}"]`
  )
  const hitSrc = cowbell.dataset.cowbellHit ?? ''
  const songSrc = cowbell.dataset.cowbellSong ?? ''
  if (!voice || hitSrc === '' || songSrc === '') {
    return
  }

  // Created on first approach so pages don't fetch audio nobody plays.
  let clips: Clips | null = null
  const prime = (): Clips => {
    if (clips === null) {
      const hit = new Audio(hitSrc)
      hit.preload = 'auto'
      const song = new Audio(songSrc)
      song.preload = 'auto'
      voice.preload = 'auto'
      clips = { hit, song }
      if (producer) {
        const producerImg = producer.querySelector('img')
        if (producerImg) {
          producerImg.setAttribute('loading', 'eager')
        }
      }
    }
    return clips
  }

  let stopButton: HTMLButtonElement | null = null
  if (producer) {
    stopButton = producer.querySelector<HTMLButtonElement>(
      '[data-cowbell-stop]'
    )
  }

  const showProducer = (shown: boolean): void => {
    if (!producer) {
      return
    }
    if (!shown && producer.contains(document.activeElement)) {
      cowbell.focus()
    }
    producer.classList.toggle('is-in', shown)
    producer.inert = !shown
  }

  let stopSequence: (() => void) | null = null
  let rings = 0
  let isSequencePlaying = false
  let lastRingAt = 0
  let beatFrame = 0

  const animateBell = (): void => {
    cowbell.classList.remove('is-ringing')
    cowbell.getBoundingClientRect()
    cowbell.classList.add('is-ringing')
  }

  const beatBell = (dir: number): void => {
    cowbell.classList.remove('is-ringing', 'is-beat')
    cowbell.style.setProperty('--beat-dir', String(dir))
    cowbell.getBoundingClientRect()
    cowbell.classList.add('is-beat')
  }

  const followSong = (song: HTMLAudioElement): void => {
    let next = 0
    let lastSongTime = -1
    let anchor = 0
    const tick = (): void => {
      const now = performance.now() / 1000
      if (song.currentTime !== lastSongTime) {
        lastSongTime = song.currentTime
        anchor = now - lastSongTime
      }
      const t = now - anchor + SWING_PEAK_LEAD
      while (next < SONG_COWBELL_HITS.length && t >= SONG_COWBELL_HITS[next]) {
        let dir = -1
        if (next % 2 === 0) {
          dir = 1
        }
        beatBell(dir)
        next += 1
      }
      if (!song.paused && !song.ended) {
        beatFrame = requestAnimationFrame(tick)
      }
    }
    cancelAnimationFrame(beatFrame)
    beatFrame = requestAnimationFrame(tick)
  }

  const ring = (): void => {
    const now = Date.now()
    if (isSequencePlaying || now - lastRingAt < 250) {
      return
    }
    lastRingAt = now
    const { hit, song } = prime()

    cowbell.style.setProperty('--ring', String(Math.min(rings + 1, 8)))
    animateBell()

    if (rings === 0) {
      hit.currentTime = 0
      hit
        .play()
        .then(() => {
          rings = 1
          return null
        })
        .catch(() => null)
      return
    }

    rings += 1
    isSequencePlaying = true
    showProducer(true)

    let songStarted = false
    let done = false
    let voiceFallback: Timer | null = null
    let finishTimer: Timer | null = null
    const listeners = new AbortController()

    // Only ever runs once: it unhooks every route back to itself.
    const finish = (): void => {
      done = true
      stopSequence = null
      listeners.abort()
      clearTimer(voiceFallback)
      clearTimer(finishTimer)
      voice.pause()
      song.pause()
      cancelAnimationFrame(beatFrame)
      cowbell.classList.remove('is-beat')
      showProducer(false)
      isSequencePlaying = false
    }

    const startSong = (): void => {
      if (songStarted || done) {
        return
      }
      songStarted = true
      voice.pause()
      clearTimer(voiceFallback)

      song.currentTime = 0
      song
        .play()
        .then(() => {
          if (!done) {
            followSong(song)
          }
          return null
        })
        .catch(() => null)
      song.addEventListener('ended', finish, { signal: listeners.signal })
      finishTimer = globalThis.setTimeout(finish, 8000)
    }

    stopSequence = finish
    voice.currentTime = 0
    voice.addEventListener('ended', startSong, {
      once: true,
      signal: listeners.signal,
    })
    voiceFallback = globalThis.setTimeout(startSong, 2500)
    voice.play().catch(startSong)
  }

  const stop = (): void => {
    if (stopSequence !== null) {
      stopSequence()
    }
  }

  const primeOnApproach = (): void => {
    prime()
  }
  cowbell.addEventListener('focus', primeOnApproach, { once: true })
  cowbell.addEventListener('pointerdown', primeOnApproach, { once: true })
  cowbell.addEventListener('mouseenter', ring)
  cowbell.addEventListener('click', ring)
  if (stopButton) {
    stopButton.addEventListener('click', stop)
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      stop()
    }
  })
  cowbell.addEventListener('animationend', () => {
    cowbell.classList.remove('is-ringing', 'is-beat')
  })
}

export const initCowbells = (): void => {
  const cowbells = [
    ...document.querySelectorAll<HTMLAnchorElement>('[data-cowbell]'),
  ].filter((cowbell) => (cowbell.dataset.cowbellBound ?? '') === '')
  for (const cowbell of cowbells) {
    bindCowbell(cowbell)
  }
}
