import { between } from './math'

// Outlasts the 900ms .lr-dust animation, for tabs where animationend never fires.
const PUFF_FALLBACK_MS = 1500

// Dust puff appended to `container` (which must be position: relative/absolute).
export const puffDust = (
  container: HTMLElement,
  x: number,
  strength: number
): void => {
  const count = 2 + Math.round(strength * 3)
  for (let i = 0; i < count; i += 1) {
    const dot = document.createElement('span')
    dot.className = 'lr-dust'
    let dir = 1
    if (i % 2 === 0) {
      dir = -1
    }
    dot.style.left = `${x}px`
    dot.style.setProperty('--dx', `${dir * between(14, 14 + 30 * strength)}px`)
    dot.style.setProperty('--dy', `${-between(6, 6 + 16 * strength)}px`)
    dot.style.setProperty('--s', `${between(0.6, 0.6 + strength)}`)
    container.append(dot)
    const remove = (): void => {
      dot.remove()
    }
    dot.addEventListener('animationend', remove, { once: true })
    globalThis.setTimeout(remove, PUFF_FALLBACK_MS)
  }
}
