// Matches the 1200ms hat-tip/nod animations plus the bubble's 200ms delay, with headroom.
const HOWDY_MS = 1800

export const initBrandHowdy = (): void => {
  const brand = document.querySelector<HTMLAnchorElement>('.lr-brand')
  if (!brand) {
    return
  }
  let howdyTimer: ReturnType<typeof setTimeout> | null = null
  brand.addEventListener('click', (event) => {
    if (globalThis.location.pathname === '/') {
      event.preventDefault()
    }
    if (howdyTimer !== null) {
      globalThis.clearTimeout(howdyTimer)
    }
    brand.classList.remove('is-howdy')
    // Reflow so rapid clicks replay the hat tip from the start.
    brand.getBoundingClientRect()
    brand.classList.add('is-howdy')
    howdyTimer = globalThis.setTimeout(() => {
      brand.classList.remove('is-howdy')
      howdyTimer = null
    }, HOWDY_MS)
  })
}
