import { prefersReducedMotion } from '../lariat/math'

const FIRE_VOLUME = 0.45
const FADE_IN_MS = 700
const FADE_OUT_MS = 500

type CampfireAudio = Pick<
  HTMLAudioElement,
  'pause' | 'paused' | 'play' | 'volume'
>

export const bindCampfireAudio = (
  footer: Pick<HTMLElement, 'addEventListener'> & EventTarget,
  audio: CampfireAudio
): void => {
  let fadeRaf = 0
  // play() resolves asynchronously; a douse that lands first must win.
  let wanted = false

  const fadeTo = (
    target: number,
    duration: number,
    onDone: (() => void) | null
  ): void => {
    cancelAnimationFrame(fadeRaf)
    const startVolume = audio.volume
    const start = performance.now()
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / duration)
      audio.volume = startVolume + (target - startVolume) * t
      if (t < 1) {
        fadeRaf = requestAnimationFrame(step)
      } else if (onDone) {
        onDone()
      }
    }
    fadeRaf = requestAnimationFrame(step)
  }

  const douse = (): void => {
    wanted = false
    if (audio.paused) {
      return
    }
    fadeTo(0, FADE_OUT_MS, () => {
      if (!wanted) {
        audio.pause()
      }
    })
  }

  const ignite = (): void => {
    wanted = true
    if (audio.paused) {
      audio.volume = 0
    }
    audio
      .play()
      .then(() => {
        if (wanted) {
          fadeTo(FIRE_VOLUME, FADE_IN_MS, null)
        } else {
          douse()
        }
        return null
      })
      .catch(() => null)
  }

  footer.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') {
      ignite()
    }
  })
  footer.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') {
      douse()
    }
  })
  // Touch has no hover-out, so a tap lights the fire and a tap anywhere else puts it out.
  footer.addEventListener('pointerdown', ignite)
  document.addEventListener('pointerdown', (event) => {
    if (!event.composedPath().includes(footer)) {
      douse()
    }
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      douse()
    }
  })
  // rAF never fires in a hidden tab, so a fade-out would leave the fire playing.
  const snuff = (): void => {
    cancelAnimationFrame(fadeRaf)
    wanted = false
    audio.pause()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      snuff()
    }
  })
  globalThis.addEventListener('pagehide', snuff)
}

const spawnEmbers = (desert: HTMLElement): void => {
  const count = 9 + Math.floor(Math.random() * 7)
  for (let i = 0; i < count; i += 1) {
    const ember = document.createElement('span')
    ember.className = 'lr-ember'
    ember.style.setProperty('--x', `${(Math.random() - 0.5) * 1.6}rem`)
    ember.style.setProperty('--dx', `${(Math.random() - 0.5) * 4}rem`)
    ember.style.setProperty('--dy', `${-(3 + Math.random() * 5)}rem`)
    ember.style.setProperty('--size', `${0.12 + Math.random() * 0.16}rem`)
    ember.style.animationDuration = `${1.3 + Math.random() * 1.4}s`
    ember.style.animationDelay = `${Math.random() * 0.35}s`
    desert.append(ember)
    ember.addEventListener('animationend', () => {
      ember.remove()
    })
  }
}

export const initCampfire = (footer: HTMLElement): void => {
  const audio = footer.querySelector<HTMLAudioElement>('[data-campfire-audio]')
  if (audio) {
    bindCampfireAudio(footer, audio)
  }
  // Stoking the campfire sends a handful of embers drifting up into the sky.
  const campfire = footer.querySelector<SVGElement>('.lr-campfire')
  const desert = footer.querySelector<HTMLElement>('.lr-desert')
  if (campfire && desert) {
    campfire.addEventListener('click', () => {
      if (!prefersReducedMotion()) {
        spawnEmbers(desert)
      }
    })
  }
}
