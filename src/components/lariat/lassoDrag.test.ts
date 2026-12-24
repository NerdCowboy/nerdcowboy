// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vite-plus/test'

import type { DragController } from './lassoDrag'
import { bindPortraitDrag } from './lassoDrag'

const fakeDrag = (canStart = true): DragController => ({
  move: vi.fn<(dx: number, dy: number) => void>(),
  release: vi.fn<() => void>(),
  start: vi.fn<() => boolean>(() => canStart),
})

const pointer = (
  type: string,
  init: Readonly<PointerEventInit> = {}
): PointerEvent => new PointerEvent(type, { button: 0, pointerId: 1, ...init })

const setup = (
  initial: DragController | null
): { current: { drag: DragController | null }; wrap: HTMLElement } => {
  const wrap = document.createElement('div')
  vi.spyOn(wrap, 'setPointerCapture').mockReturnValue()
  const current = { drag: initial }
  bindPortraitDrag(wrap, () => current.drag)
  return { current, wrap }
}

describe('bindPortraitDrag', () => {
  it('captures the pointer and drags by the offset from the press', () => {
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 20 }))
    expect(drag.start).toHaveBeenCalledOnce()
    expect(wrap.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    expect(wrap.classList.contains('is-dragging')).toBe(true)

    wrap.dispatchEvent(pointer('pointermove', { clientX: 25, clientY: 5 }))
    expect(drag.move).toHaveBeenCalledExactlyOnceWith(15, -15)
  })

  it('releases on pointerup and stops following afterwards', () => {
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(pointer('pointerdown'))
    wrap.dispatchEvent(pointer('pointerup'))
    expect(drag.release).toHaveBeenCalledOnce()
    expect(wrap.classList.contains('is-dragging')).toBe(false)

    wrap.dispatchEvent(pointer('pointermove', { clientX: 50, clientY: 50 }))
    wrap.dispatchEvent(pointer('pointerup'))
    expect(drag.move).not.toHaveBeenCalled()
    expect(drag.release).toHaveBeenCalledOnce()
  })

  it('ignores secondary buttons, a missing lasso, and refused starts', () => {
    const drag = fakeDrag(false)
    const { current, wrap } = setup(null)
    wrap.dispatchEvent(pointer('pointerdown'))
    current.drag = drag
    wrap.dispatchEvent(pointer('pointerdown', { button: 2 }))
    expect(drag.start).not.toHaveBeenCalled()
    wrap.dispatchEvent(pointer('pointerdown'))
    expect(drag.start).toHaveBeenCalledOnce()
    expect(wrap.classList.contains('is-dragging')).toBe(false)
    wrap.dispatchEvent(pointer('pointermove'))
    expect(drag.move).not.toHaveBeenCalled()
  })

  it('only follows the pointer that started the drag', () => {
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(pointer('pointerdown'))
    wrap.dispatchEvent(pointer('pointermove', { clientX: 9, pointerId: 2 }))
    wrap.dispatchEvent(pointer('pointercancel', { pointerId: 2 }))
    expect(drag.move).not.toHaveBeenCalled()
    expect(drag.release).not.toHaveBeenCalled()
    wrap.dispatchEvent(pointer('pointercancel'))
    expect(drag.release).toHaveBeenCalledOnce()
  })

  it('ends the drag even if the lasso was torn down mid-drag', () => {
    const drag = fakeDrag()
    const { current, wrap } = setup(drag)
    wrap.dispatchEvent(pointer('pointerdown'))
    current.drag = null
    wrap.dispatchEvent(pointer('pointermove', { clientX: 9 }))
    wrap.dispatchEvent(pointer('pointerup'))
    expect(drag.move).not.toHaveBeenCalled()
    expect(drag.release).not.toHaveBeenCalled()
    expect(wrap.classList.contains('is-dragging')).toBe(false)
  })
})
