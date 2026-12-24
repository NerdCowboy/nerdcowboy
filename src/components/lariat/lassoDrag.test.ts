// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vite-plus/test'

import type { DragController } from './lassoDrag'
import { TOUCH_HOLD_MS, bindPortraitDrag } from './lassoDrag'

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

const touch = (
  type: string,
  init: Readonly<PointerEventInit> = {}
): PointerEvent => pointer(type, { pointerType: 'touch', ...init })

describe('bindPortraitDrag touch hold', () => {
  it('starts the lasso only after a still hold, from the press point', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown', { clientX: 10, clientY: 20 }))
    vi.advanceTimersByTime(TOUCH_HOLD_MS - 1)
    expect(drag.start).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(drag.start).toHaveBeenCalledOnce()
    expect(wrap.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    expect(wrap.classList.contains('is-dragging')).toBe(true)

    wrap.dispatchEvent(touch('pointermove', { clientX: 25, clientY: 5 }))
    expect(drag.move).toHaveBeenCalledExactlyOnceWith(15, -15)
  })

  it('lets a quick swipe scroll instead of starting the lasso', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown', { clientX: 10, clientY: 10 }))
    wrap.dispatchEvent(touch('pointermove', { clientX: 10, clientY: 40 }))
    vi.advanceTimersByTime(TOUCH_HOLD_MS * 2)
    expect(drag.start).not.toHaveBeenCalled()
    expect(wrap.classList.contains('is-dragging')).toBe(false)

    wrap.dispatchEvent(touch('pointermove', { clientX: 50, clientY: 50 }))
    expect(drag.move).not.toHaveBeenCalled()
  })

  it('tolerates small jitter during the hold', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown', { clientX: 10, clientY: 10 }))
    wrap.dispatchEvent(touch('pointermove', { clientX: 13, clientY: 13 }))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    expect(drag.start).toHaveBeenCalledOnce()
  })

  it('does nothing for a tap that lifts before the hold', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown'))
    wrap.dispatchEvent(touch('pointerup'))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    expect(drag.start).not.toHaveBeenCalled()
    expect(drag.release).not.toHaveBeenCalled()
  })

  it('cancels the hold when the browser takes the touch for scrolling', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown'))
    wrap.dispatchEvent(touch('pointercancel'))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    expect(drag.start).not.toHaveBeenCalled()
  })

  it('ignores other pointers during the hold', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown'))
    wrap.dispatchEvent(touch('pointermove', { clientX: 90, pointerId: 2 }))
    wrap.dispatchEvent(touch('pointerup', { pointerId: 2 }))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    expect(drag.start).toHaveBeenCalledOnce()
  })

  it('restarts the hold for a new press', () => {
    vi.useFakeTimers()
    const drag = fakeDrag()
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown'))
    vi.advanceTimersByTime(TOUCH_HOLD_MS - 10)
    wrap.dispatchEvent(touch('pointerdown', { pointerId: 2 }))
    vi.advanceTimersByTime(TOUCH_HOLD_MS - 10)
    expect(drag.start).not.toHaveBeenCalled()
    vi.advanceTimersByTime(10)
    expect(drag.start).toHaveBeenCalledOnce()
    expect(wrap.setPointerCapture).toHaveBeenCalledExactlyOnceWith(2)
  })

  it('does not mark the portrait as dragging when the lasso refuses', () => {
    vi.useFakeTimers()
    const drag = fakeDrag(false)
    const { wrap } = setup(drag)
    wrap.dispatchEvent(touch('pointerdown'))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    expect(drag.start).toHaveBeenCalledOnce()
    expect(wrap.classList.contains('is-dragging')).toBe(false)
  })

  it('blocks page scrolling only while the lasso owns the press', () => {
    vi.useFakeTimers()
    const { wrap } = setup(fakeDrag())
    const moveBefore = new Event('touchmove', { cancelable: true })
    wrap.dispatchEvent(moveBefore)
    expect(moveBefore.defaultPrevented).toBe(false)

    wrap.dispatchEvent(touch('pointerdown'))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    const moveAfter = new Event('touchmove', { cancelable: true })
    wrap.dispatchEvent(moveAfter)
    expect(moveAfter.defaultPrevented).toBe(true)
  })

  it('suppresses the long-press context menu only while the lasso owns the press', () => {
    vi.useFakeTimers()
    const { wrap } = setup(fakeDrag())
    const menuBefore = new Event('contextmenu', { cancelable: true })
    wrap.dispatchEvent(menuBefore)
    expect(menuBefore.defaultPrevented).toBe(false)

    wrap.dispatchEvent(touch('pointerdown'))
    vi.advanceTimersByTime(TOUCH_HOLD_MS)
    const menuDuring = new Event('contextmenu', { cancelable: true })
    wrap.dispatchEvent(menuDuring)
    expect(menuDuring.defaultPrevented).toBe(true)
  })
})
