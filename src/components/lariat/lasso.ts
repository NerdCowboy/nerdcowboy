import { onRelayout } from './dom'
import type { DragController } from './lassoDrag'
import { bindPortraitDrag } from './lassoDrag'
import { buildLassoSvg, measureLasso } from './lassoGeometry'
import type { LassoDrag, LassoScene } from './lassoMotion'
import { createLassoDrag, joltTransform, renderThrow } from './lassoMotion'
import { prefersReducedMotion } from './math'
import { createScrunch } from './scrunch'

// Keep in sync with the stacked-layout breakpoint in HomeContent.css.
const NARROW_QUERY = '(width <= 53.75em)'
const INTRO_DELAY_MS = 600
const INTRO_MS = 1150

export const initLasso = (): void => {
  const photoEl = document.querySelector<HTMLElement>('.lr-photo')
  let scrunch: ReturnType<typeof createScrunch> | null = null
  if (photoEl) {
    scrunch = createScrunch(photoEl)
  }

  const loop = { raf: 0 }
  let dragLasso: DragController | null = null
  let played = false
  let laidOutKey = ''

  const playIntro = (
    svg: SVGSVGElement,
    scene: LassoScene,
    drag: LassoDrag
  ): void => {
    played = true
    svg.style.opacity = '0'
    const startTime = performance.now() + INTRO_DELAY_MS
    const tick = (now: number): void => {
      if (now < startTime) {
        loop.raf = requestAnimationFrame(tick)
        return
      }
      svg.style.opacity = '1'
      const prog = Math.min(1, (now - startTime) / INTRO_MS)
      renderThrow(scene, prog)
      scene.portrait.style.transform = joltTransform(prog)
      if (prog < 1) {
        loop.raf = requestAnimationFrame(tick)
        return
      }
      drag.markSettled()
    }
    loop.raf = requestAnimationFrame(tick)
  }

  const layoutLasso = (): void => {
    const zone = document.querySelector<HTMLElement>('.lr-lasso-zone')
    const svg = document.querySelector<SVGSVGElement>('.lr-lasso')
    const portrait = document.querySelector<HTMLElement>('.lr-portrait')
    const logos = document.querySelector<HTMLElement>('.lr-logos')
    // Keyed on the portrait's untransformed wrapper, so a jolt or drag in
    // progress can't trigger a relayout on its own.
    const anchor = document.querySelector<HTMLElement>('.lr-portrait-wrap')
    if (!zone || !svg || !portrait || !anchor || !logos) {
      return
    }

    const z = zone.getBoundingClientRect()
    const topOf = (node: Element): number =>
      node.getBoundingClientRect().top - z.top
    const key = [z.width, z.height, topOf(anchor), topOf(logos)].join(',')
    if (key === laidOutKey) {
      return
    }
    laidOutKey = key
    cancelAnimationFrame(loop.raf)
    dragLasso = null
    portrait.style.transform = ''

    const narrow = globalThis.matchMedia(NARROW_QUERY).matches
    svg.setAttribute('viewBox', `0 0 ${z.width} ${z.height}`)

    const w = portrait.offsetWidth
    const ht = portrait.offsetHeight
    const geo = measureLasso({
      logosRect: logos.getBoundingClientRect(),
      narrow,
      portraitHeight: ht,
      portraitRect: portrait.getBoundingClientRect(),
      portraitWidth: w,
      zoneRect: z,
    })

    if (scrunch) {
      scrunch.setup({
        depth: geo.pinchDepth,
        height: ht,
        pinchX: geo.pinchX,
        pinchY: geo.pinchY,
        width: w,
      })
    }
    let clip = ''
    const setScrunch = (amount: number): void => {
      if (!scrunch) {
        return
      }
      const next = `path('${scrunch.set(amount)}')`
      if (next !== clip) {
        clip = next
        portrait.style.clipPath = next
      }
    }
    setScrunch(0)

    const scene: LassoScene = {
      geo,
      narrow,
      nodes: buildLassoSvg(svg, geo),
      portrait,
      setScrunch,
    }
    if (prefersReducedMotion()) {
      renderThrow(scene, 1)
      return
    }

    const drag = createLassoDrag(scene, loop)
    dragLasso = drag.controller
    if (!played) {
      playIntro(svg, scene, drag)
      return
    }
    svg.style.opacity = '1'
    renderThrow(scene, 1)
    drag.markSettled()
  }

  onRelayout(layoutLasso)

  const portraitWrap = document.querySelector<HTMLElement>('.lr-portrait-wrap')
  if (portraitWrap) {
    bindPortraitDrag(portraitWrap, () => dragLasso)
  }
}
