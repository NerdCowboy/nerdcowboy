export interface DragController {
  move: (dx: number, dy: number) => void
  release: () => void
  start: () => boolean
}

export const bindPortraitDrag = (
  portraitWrap: HTMLElement,
  getDrag: () => DragController | null
): void => {
  let startX = 0
  let startY = 0
  let activeId: number | null = null
  portraitWrap.addEventListener('pointerdown', (e) => {
    const drag = getDrag()
    if (e.button !== 0 || !drag || !drag.start()) {
      return
    }
    activeId = e.pointerId
    startX = e.clientX
    startY = e.clientY
    portraitWrap.setPointerCapture(e.pointerId)
    portraitWrap.classList.add('is-dragging')
  })
  portraitWrap.addEventListener('pointermove', (e) => {
    const drag = getDrag()
    if (activeId !== e.pointerId || !drag) {
      return
    }
    drag.move(e.clientX - startX, e.clientY - startY)
  })
  const endDrag = (e: PointerEvent): void => {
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
