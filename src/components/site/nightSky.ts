const DAY_MS = 86_400_000
const RECHECK_MS = 5 * 60_000

// Sunset and sunrise drift with the seasons (about 5:20pm/7:30am in December,
// 7:40pm/5:20am in June).
export const isNight = (now: Date): boolean => {
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / DAY_MS
  )
  const season = Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365)
  const hour = now.getHours() + now.getMinutes() / 60
  const sunset = 18.5 - 1.2 * season
  const sunrise = 6.4 + 1.1 * season
  return hour >= sunset || hour < sunrise
}

// After local sundown, a few faint stars come out over the cacti.
export const initNightSky = (footer: {
  classList: Pick<DOMTokenList, 'toggle'>
}): void => {
  let timer: ReturnType<typeof globalThis.setInterval> | null = null
  const update = (): void => {
    footer.classList.toggle('is-night', isNight(new Date()))
  }
  // Re-check on return to the tab, and only keep a timer while it's visible.
  const watch = (): void => {
    if (timer !== null) {
      globalThis.clearInterval(timer)
    }
    update()
    if (!document.hidden) {
      timer = globalThis.setInterval(update, RECHECK_MS)
    }
  }
  watch()
  document.addEventListener('visibilitychange', watch)
}
