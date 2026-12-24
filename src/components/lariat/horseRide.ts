// Muybridge's 1878 "Horse in Motion" (public domain), traced into a 15-frame
// silhouette sprite with a cowboy hat on the rider; CSS steps the gallop cycle.
import { trackWidth } from './dom'
import { puffDust } from './dust'
import { clamp01, prefersReducedMotion } from './math'
import { playHorseGallop } from './tumbleSound'

const DURATION_MS = 3400

// One horse on screen at a time, whichever easter egg called it.
const herd = { riding: false }

export interface Ground {
  el: HTMLElement
  onFooter: boolean
}

export const spawnHorse = (
  sprite: string,
  { el: ground, onFooter }: Ground,
  onDone?: () => void
): void => {
  if (herd.riding || prefersReducedMotion()) {
    if (onDone) {
      queueMicrotask(onDone)
    }
    return
  }
  herd.riding = true
  const horse = document.createElement('div')
  horse.className = 'lr-horse'
  if (onFooter) {
    horse.classList.add('is-footer')
  }
  horse.style.maskImage = `url("${sprite}")`
  ground.append(horse)

  const stage = trackWidth(ground)
  const horseWidth = horse.offsetWidth
  const start = performance.now()
  let nextPuff = 0.06
  playHorseGallop(DURATION_MS / 1000)

  const step = (now: number): void => {
    const width = stage.width()
    const t = clamp01((now - start) / DURATION_MS)
    const x = -horseWidth + (width + horseWidth * 2) * t
    horse.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`

    if (t >= nextPuff && x > -horseWidth * 0.5 && x < width) {
      puffDust(ground, x + horseWidth * 0.3, 0.6)
      nextPuff = t + 0.05
    }

    if (t < 1) {
      requestAnimationFrame(step)
      return
    }
    stage.stop()
    horse.remove()
    herd.riding = false
    if (onDone) {
      onDone()
    }
  }

  requestAnimationFrame(step)
}

// The footer's desert when it's fully on screen, else the viewport floor.
export const pickGround = (fallback: HTMLElement): Ground => {
  const desert = document.querySelector<HTMLElement>('.lr-desert')
  if (desert) {
    const rect = desert.getBoundingClientRect()
    if (rect.top >= 0 && rect.bottom <= globalThis.innerHeight) {
      return { el: desert, onFooter: true }
    }
  }
  return { el: fallback, onFooter: false }
}
