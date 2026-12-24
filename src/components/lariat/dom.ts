interface WidthTracker {
  stop: () => void
  width: () => number
}

// Cached clientWidth, so animation frames never force a layout read.
export const trackWidth = (target: HTMLElement): WidthTracker => {
  let width = target.clientWidth
  const observer = new ResizeObserver(() => {
    width = target.clientWidth
  })
  observer.observe(target)
  return {
    stop: (): void => {
      observer.disconnect()
    },
    width: () => width,
  }
}

// Runs `layout` once web fonts settle, then again after each burst of resizes.
export const onRelayout = (layout: () => void): void => {
  let timer: ReturnType<typeof setTimeout> | null = null
  globalThis.addEventListener('resize', () => {
    if (timer !== null) {
      globalThis.clearTimeout(timer)
    }
    timer = globalThis.setTimeout(layout, 150)
  })
  document.fonts.ready
    .then(() => {
      layout()
      return null
    })
    .catch(() => null)
}
