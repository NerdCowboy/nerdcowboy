import { initDusk } from '../lariat/dusk'
import { prefersReducedMotion } from '../lariat/math'
import { rollWeedOn } from '../lariat/rollWeed'
import { initCampfire } from './campfire'
import { initNightSky } from './nightSky'

// The footer tumbleweed's 2.125rem at the default root size, for when it
// hasn't been laid out.
const FALLBACK_WEED_PX = 34

interface Roll {
  cancel: (() => void) | null
}

const initCactus = (footer: HTMLElement): void => {
  const cactus = footer.querySelector<SVGGElement>('[data-waving-cactus]')
  const hit = footer.querySelector<SVGRectElement>('.lr-cactus-hit')
  if (!cactus || !hit) {
    return
  }
  hit.addEventListener('pointerenter', () => {
    if (!prefersReducedMotion()) {
      cactus.classList.add('is-waving')
    }
  })
  cactus.addEventListener('animationend', () => {
    cactus.classList.remove('is-waving')
  })
}

const initFooterTumble = (footer: HTMLElement): void => {
  const tumble = footer.querySelector<HTMLElement>('[data-tumble]')
  const stage = footer.querySelector<HTMLElement>('.lr-desert')
  if (!tumble || !stage) {
    return
  }
  // Claimed before rolling starts, since onEnd may run before rollWeedOn returns.
  let active: Roll | null = null

  const roll = (onDone: () => void): void => {
    if (active !== null || prefersReducedMotion()) {
      onDone()
      return
    }
    const current: Roll = { cancel: null }
    active = current
    const cancel = rollWeedOn(stage, tumble, {
      loudness: 0.6,
      onEnd: () => {
        if (active === current) {
          active = null
        }
        tumble.classList.remove('is-rolling')
        onDone()
      },
      onStart: () => {
        tumble.classList.add('is-rolling')
      },
      size: tumble.offsetWidth || FALLBACK_WEED_PX,
      widthOf: footer,
    })
    if (active === current) {
      current.cancel = cancel
    }
  }

  initDusk(footer, roll)
  globalThis.addEventListener('pagehide', () => {
    if (active !== null && active.cancel !== null) {
      active.cancel()
    }
  })
}

export const initFooterScene = (): void => {
  const footer = document.querySelector<HTMLElement>('.lr-footer')
  if (!footer) {
    return
  }
  initCactus(footer)
  initFooterTumble(footer)
  initCampfire(footer)
  initNightSky(footer)
}
