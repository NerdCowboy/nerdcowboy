export interface DragController {
  move: (dx: number, dy: number) => void
  release: () => void
  start: () => boolean
}

/** A touch press must stay put this long before the lasso takes over. */
export const TOUCH_HOLD_MS = 250
/** Movement (px) during a touch press that means "scroll", not "lasso". */
const SCROLL_SLOP_PX = 8

interface Press {
  id: number
  x: number
  y: number
}

export const bindPortraitDrag = (
  portraitWrap: HTMLElement,
  getDrag: () => DragController | null
): void => {
  let startX = 0
  let startY = 0
  let activeId: number | null = null
  let pending: Press | null = null
  let holdTimer: ReturnType<typeof globalThis.setTimeout> | null = null

  const cancelHold = (): void => {
    if (holdTimer !== null) {
      globalThis.clearTimeout(holdTimer)
    }
    pending = null
  }

  const beginDrag = (id: number, x: number, y: number): void => {
    const drag = getDrag()
    if (!drag || !drag.start()) {
      return
    }
    activeId = id
    startX = x
    startY = y
    portraitWrap.setPointerCapture(id)
    portraitWrap.classList.add('is-dragging')
  }

  portraitWrap.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) {
      return
    }
    if (e.pointerType !== 'touch') {
      beginDrag(e.pointerId, e.clientX, e.clientY)
      return
    }
    // Touch: wait for a still hold, so a swipe still scrolls the page.
    cancelHold()
    const press = { id: e.pointerId, x: e.clientX, y: e.clientY }
    pending = press
    holdTimer = globalThis.setTimeout(() => {
      pending = null
      beginDrag(press.id, press.x, press.y)
    }, TOUCH_HOLD_MS)
  })

  portraitWrap.addEventListener('pointermove', (e) => {
    if (pending && pending.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - pending.x, e.clientY - pending.y)
      if (moved > SCROLL_SLOP_PX) {
        cancelHold()
      }
      return
    }
    const drag = getDrag()
    if (activeId !== e.pointerId || !drag) {
      return
    }
    drag.move(e.clientX - startX, e.clientY - startY)
  })

  // Once the lasso has the press, stop the page from scrolling under the finger.
  portraitWrap.addEventListener(
    'touchmove',
    (e) => {
      if (activeId !== null) {
        e.preventDefault()
      }
    },
    { passive: false }
  )

  // Android fires a context menu on long press; the lasso owns that press.
  portraitWrap.addEventListener('contextmenu', (e) => {
    if (activeId !== null) {
      e.preventDefault()
    }
  })

  const endDrag = (e: PointerEvent): void => {
    if (pending && pending.id === e.pointerId) {
      cancelHold()
    }
    if (activeId !== e.pointerId) {
      return
    }
    activeId = null
    portraitWrap.classList.remove('is-dragging')
    const drag = getDrag()
    if (drag) {
      drag.release()
    }
  }
  portraitWrap.addEventListener('pointerup', endDrag)
  portraitWrap.addEventListener('pointercancel', endDrag)
}
