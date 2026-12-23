// Hovering or focusing the footer sets the sun over 18s and plays three desert
// treats in order, with breathing room between each and no overlap:
// 1. Tumbleweed  2. Galloping horse  3. Dust devil.
// Leaving the footer calls off anything that hasn't started yet; a treat already
// under way finishes before a new sequence can begin.
import { spawnDustDevil } from './dustDevil'
import { spawnHorse } from './horseRide'

const START_DELAY_MS = 3500
const GAP_MS = 3500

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

  footer.addEventListener('mouseenter', () => {
    hovering = true
    settle()
  })
  footer.addEventListener('mouseleave', () => {
    hovering = false
    callOff()
  })
  footer.addEventListener('focusin', () => {
    focused = true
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
    }, 0)
  })
  globalThis.addEventListener('pagehide', () => {
    hovering = false
    focused = false
    callOff()
  })
}
