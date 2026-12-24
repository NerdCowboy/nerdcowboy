// Tumbleweeds that blow across the bottom of the viewport: one posse when someone
// types "yeehaw", and a scattered, irregular stream once the page sits idle.
import type { Ground } from './horseRide'
import { pickGround, spawnHorse } from './horseRide'
import { between, prefersReducedMotion } from './math'
import { rollWeedOn } from './rollWeed'

const IDLE_MS = 60_000
const MAX_IN_FLIGHT = 2
const SECRET = 'yeehaw'

// Same-ish weeds: enough variance to look natural, never a giant next to a runt.
const weedSize = (): number => between(76, 96)

// Uneven gaps between idle gusts, with the occasional long lull.
const gustWait = (): number => {
  if (Math.random() < 0.25) {
    return between(14_000, 26_000)
  }
  return between(3000, 11_000)
}

// The footer horse is ~0.4× its viewport size, so its weeds shrink to match.
const FOOTER_SCALE = 0.4

export const initTumbleweedDrift = (stage: HTMLElement): void => {
  const src = stage.dataset.src ?? ''
  const horseSrc = stage.dataset.horseSrc ?? ''
  if (src === '') {
    return
  }
  let inFlight = 0
  const floor: Ground = { el: stage, onFooter: false }

  const spawn = (fullSize: number, ground = floor): void => {
    if (
      inFlight >= MAX_IN_FLIGHT ||
      document.hidden ||
      prefersReducedMotion()
    ) {
      return
    }
    inFlight += 1
    const { el, onFooter } = ground
    let size = fullSize
    const weed = document.createElement('div')
    weed.className = 'lr-drift'
    if (onFooter) {
      size *= FOOTER_SCALE
      weed.classList.add('is-footer')
    }
    weed.style.width = `${size}px`
    weed.style.height = `${size}px`
    const img = document.createElement('img')
    img.src = src
    img.alt = ''
    img.decoding = 'async'
    weed.append(img)
    el.append(weed)

    rollWeedOn(el, weed, {
      loudness: Math.min(1, fullSize / 96),
      onEnd: () => {
        weed.remove()
        inFlight -= 1
      },
      size,
    })
  }

  const rideOut = (ground: Ground): void => {
    if (horseSrc !== '') {
      spawnHorse(horseSrc, ground)
    }
  }

  // Yeehaw: a lead weed, sometimes trailed by a straggler.
  let typed = ''
  globalThis.addEventListener('keydown', (e) => {
    const focused = document.activeElement
    const typingInField =
      focused !== null &&
      focused.closest('input, textarea, select, [contenteditable="true"]') !==
        null
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      typingInField ||
      e.key.length !== 1
    ) {
      return
    }
    typed = (typed + e.key.toLowerCase()).slice(-SECRET.length)
    if (typed !== SECRET) {
      return
    }
    typed = ''
    const ground = pickGround(stage)
    rideOut(ground)
    spawn(weedSize(), ground)
    globalThis.setTimeout(
      () => {
        spawn(weedSize(), ground)
      },
      between(250, 900)
    )
  })

  // Idle: after a quiet minute, weeds blow through at uneven intervals and
  // sizes, sometimes in pairs, sometimes after a long lull, until the visitor
  // stirs. Activity only stamps a time; one timer chain checks it.
  let lastActivity = performance.now()
  let gusting = false

  const check = (): void => {
    const quiet = performance.now() - lastActivity
    if (quiet < IDLE_MS) {
      gusting = false
      globalThis.setTimeout(check, IDLE_MS - quiet + between(400, 2500))
      return
    }
    if (gusting) {
      spawn(weedSize())
      if (Math.random() < 0.3) {
        globalThis.setTimeout(
          () => {
            spawn(weedSize())
          },
          between(350, 1600)
        )
      }
    }
    gusting = true
    globalThis.setTimeout(check, gustWait())
  }

  const stir = (): void => {
    lastActivity = performance.now()
  }

  for (const type of [
    'pointermove',
    'pointerdown',
    'keydown',
    'scroll',
    'wheel',
    'touchstart',
  ]) {
    globalThis.addEventListener(type, stir, { passive: true })
  }
  check()
}
