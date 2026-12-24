// Hovering or focusing the footer sets the sun over 18s and plays three desert
// treats in order, with breathing room between each and no overlap:
// 1. Tumbleweed  2. Galloping horse  3. Dust devil.
// Leaving the footer calls off anything that hasn't started yet; a treat already
// under way finishes before a new sequence can begin.
import { spawnDustDevil } from './dustDevil'
import { spawnHorse } from './horseRide'

const START_DELAY_MS = 3500
const GAP_MS = 3500
// Matches the sun's opacity transition in sky.css.
const SUN_FADE_MS = 1200

export const initDusk = (
  footer: HTMLElement,
  startTumble: (onDone: () => void) => void
): void => {
  const desert = footer.querySelector<HTMLElement>('.lr-desert')
  if (desert === null) {
    return
  }
  const star = footer.querySelector<HTMLElement>('.lr-shooting-star')
  const sprite = desert.dataset.horseSrc ?? ''
  let timer: ReturnType<typeof setTimeout> | null = null
  let fadeTimer: ReturnType<typeof setTimeout> | null = null
  let active = false
  let hovering = false
  let focused = false
  const engaged = (): boolean => hovering || focused

  if (star) {
    star.addEventListener('animationend', () => {
      star.classList.remove('is-shooting')
    })
  }

  const schedule = (fn: () => void, ms: number): void => {
    if (!engaged()) {
      active = false
      return
    }
    timer = globalThis.setTimeout(() => {
      timer = null
      if (!engaged()) {
        active = false
        return
      }
      fn()
    }, ms)
  }

  const runShootingStar = (): void => {
    if (star) {
      star.classList.remove('is-shooting')
      star.getBoundingClientRect()
      star.classList.add('is-shooting')
    }
    active = false
  }

  const runDustDevil = (): void => {
    spawnDustDevil(desert, () => {
      schedule(runShootingStar, GAP_MS)
    })
  }

  const runHorse = (): void => {
    if (sprite === '') {
      runDustDevil()
      return
    }
    spawnHorse(sprite, { el: desert, onFooter: true }, () => {
      schedule(runDustDevil, GAP_MS)
    })
  }

  const settle = (): void => {
    if (active) {
      return
    }
    active = true
    schedule(() => {
      startTumble(() => {
        schedule(runHorse, GAP_MS)
      })
    }, START_DELAY_MS)
  }

  // Only a pending gap can be cancelled; an in-flight treat ends the sequence
  // itself once it's done, via schedule().
  const callOff = (): void => {
    if (engaged() || timer === null) {
      return
    }
    globalThis.clearTimeout(timer)
    timer = null
    active = false
  }

  const stopFade = (): void => {
    if (fadeTimer !== null) {
      globalThis.clearTimeout(fadeTimer)
      fadeTimer = null
    }
    footer.classList.remove('is-dusk-fading')
  }

  // The sun's animations hang off this class rather than :hover alone, since
  // Chrome restyles between losing :hover and firing mouseleave, which would
  // restart them before the fade could freeze them.
  const raiseSun = (): void => {
    stopFade()
    footer.classList.add('is-dusk')
  }

  // Freezes the sun where it is and fades it out, so it doesn't snap back to
  // its starting point; once it's invisible the sunset resets.
  const fadeSun = (): void => {
    if (engaged()) {
      return
    }
    stopFade()
    footer.classList.remove('is-dusk')
    footer.classList.add('is-dusk-fading')
    fadeTimer = globalThis.setTimeout(() => {
      fadeTimer = null
      footer.classList.remove('is-dusk-fading')
    }, SUN_FADE_MS)
  }

  footer.addEventListener('mouseenter', () => {
    hovering = true
    raiseSun()
    settle()
  })
  footer.addEventListener('mouseleave', () => {
    hovering = false
    callOff()
    fadeSun()
  })
  footer.addEventListener('focusin', () => {
    focused = true
    raiseSun()
    settle()
  })
  // Focus has moved on by the next task, so activeElement is the new target.
  footer.addEventListener('focusout', () => {
    globalThis.setTimeout(() => {
      if (footer.contains(document.activeElement)) {
        return
      }
      focused = false
      callOff()
      fadeSun()
    }, 0)
  })
  globalThis.addEventListener('pagehide', () => {
    hovering = false
    focused = false
    callOff()
    fadeSun()
  })
}
