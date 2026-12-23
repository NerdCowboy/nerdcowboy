// The lasso's two motions: the intro throw (fly in, then cinch and settle) and
// the springy drag that lets visitors tug the roped portrait around.
import type { DragController } from './lassoDrag'
import type { LassoGeometry, LassoSvgNodes } from './lassoGeometry'
import {
  PHOTO_ROTATION,
  applyRopePoints,
  buildSpokePoints,
} from './lassoGeometry'
import { clamp, easeOutCubic } from './math'
import type { Pt } from './rope'

// Share of the throw spent flying in; the rest cinches the loop and settles.
const FLY_SPLIT = 0.58
const SETTLE_SPAN = 1 - FLY_SPLIT

export interface LassoScene {
  geo: LassoGeometry
  narrow: boolean
  nodes: LassoSvgNodes
  portrait: HTMLElement
  setScrunch: (amount: number) => void
}

const settleProgress = (prog: number): number => {
  if (prog <= FLY_SPLIT) {
    return 0
  }
  return (prog - FLY_SPLIT) / SETTLE_SPAN
}

const throwPath = (
  narrow: boolean,
  pcx: number
): {
  arcLift: number
  offXBase: number
  offYBase: number
  whipBase: number
} => {
  if (narrow) {
    return { arcLift: 90, offXBase: -260, offYBase: 140, whipBase: 30 }
  }
  return { arcLift: 135, offXBase: -(pcx + 180), offYBase: 120, whipBase: 52 }
}

export const renderThrow = (
  { geo, narrow, nodes, setScrunch }: LassoScene,
  prog: number
): void => {
  const flyT = Math.min(1, prog / FLY_SPLIT)
  const flyE = easeOutCubic(flyT)
  const settleT = settleProgress(prog)
  const { arcLift, offXBase, offYBase, whipBase } = throwPath(narrow, geo.pcx)
  const offX = (1 - flyE) * offXBase
  const offY = (1 - flyE) * offYBase - Math.sin(flyT * Math.PI) * arcLift

  let cinch = 1.11
  if (settleT > 0) {
    cinch = 1 + 0.11 * Math.exp(-5.5 * settleT) * Math.cos(9 * settleT)
  }
  const scaleX = (0.72 + 0.28 * flyE) * cinch
  const scaleY = (0.38 + 0.62 * flyE) * cinch
  const spin = (1 - flyE) * -0.55

  const cosS = Math.cos(spin)
  const sinS = Math.sin(spin)
  const loopPts: Array<Pt> = geo.restLoop.map((pt) => {
    const lx = (pt.x - geo.cx) * scaleX
    const ly = (pt.y - geo.cy) * scaleY
    return {
      x: geo.cx + offX + lx * cosS - ly * sinS,
      y: geo.cy + offY + lx * sinS + ly * cosS,
    }
  })

  const [h] = loopPts
  const spokePts = buildSpokePoints({
    flyE,
    h,
    land: geo.land,
    prog,
    startX: geo.spokeStartX,
    whipAmp: (1 - prog) ** 1.4 * whipBase,
    y0: geo.y0,
  })

  applyRopePoints(nodes, [...spokePts, ...loopPts], loopPts)

  let grip = 0
  if (settleT >= 1) {
    grip = 1
  } else if (settleT > 0) {
    grip = 1 - Math.exp(-6 * settleT) * Math.cos(10 * settleT)
  }
  setScrunch(grip)
}

// The portrait jolts as the loop cinches, then rests in its CSS rotation.
export const joltTransform = (prog: number): string => {
  if (prog < FLY_SPLIT || prog >= 1) {
    return ''
  }
  const u = settleProgress(prog)
  const jolt = Math.exp(-5 * u) * Math.sin(u * Math.PI * 2.5)
  const tx = -7 * jolt
  const ty = 4 * jolt
  const joltRot = PHOTO_ROTATION - 2.6 * jolt
  return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) rotate(${joltRot.toFixed(2)}deg)`
}

export interface LassoDrag {
  controller: DragController
  markSettled: () => void
}

export const createLassoDrag = (
  scene: LassoScene,
  loop: { raf: number }
): LassoDrag => {
  const { geo, nodes, portrait, setScrunch } = scene
  let settled = false
  let dragging = false
  let dragX = 0
  let dragY = 0
  let targetX = 0
  let targetY = 0
  let baseX = 0
  let baseY = 0
  let vx = 0
  let vy = 0
  let simLast = 0

  const spokeReach = geo.restSpoke.map(
    (_, i) =>
      Math.sin(((i / Math.max(1, geo.restSpoke.length)) * Math.PI) / 2) ** 1.4
  )
  const spokeOffset = geo.restSpoke.map(() => ({ x: 0, y: 0 }))

  const renderDrag = (ox: number, oy: number): void => {
    const pull = Math.min(1, Math.hypot(ox, oy) / 140)
    const cinch = 1 - pull * 0.065
    const loopPts: Array<Pt> = geo.restLoop.map((pt) => ({
      x: geo.pcx + ox + (pt.x - geo.pcx) * cinch,
      y: geo.pcy + oy + (pt.y - geo.pcy) * cinch,
    }))
    const spokePts = geo.restSpoke.map((pt, i) => ({
      x: pt.x + spokeOffset[i].x,
      y: pt.y + spokeOffset[i].y,
    }))
    applyRopePoints(nodes, [...spokePts, ...loopPts], loopPts)
    nodes.tuckPoly.setAttribute(
      'transform',
      `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`
    )
    portrait.style.transform = `translate(${ox.toFixed(1)}px, ${oy.toFixed(1)}px) rotate(${PHOTO_ROTATION}deg)`
    setScrunch(1 + pull * 0.7)
  }

  const rest = (): void => {
    dragX = 0
    dragY = 0
    for (const offset of spokeOffset) {
      offset.x = 0
      offset.y = 0
    }
    nodes.tuckPoly.removeAttribute('transform')
    portrait.style.transform = ''
    renderThrow(scene, 1)
    settled = true
  }

  const simulate = (now: number): void => {
    const dt = clamp((now - simLast) / 1000, 0, 0.032)
    simLast = now
    if (dragging) {
      dragX = targetX
      dragY = targetY
      vx = 0
      vy = 0
    } else {
      vx += (-220 * dragX - 16 * vx) * dt
      vy += (-220 * dragY - 16 * vy) * dt
      dragX += vx * dt
      dragY += vy * dt
    }
    let lagging = 0
    for (const [i, offset] of spokeOffset.entries()) {
      const segReach = spokeReach[i]
      const ease = 1 - Math.exp(-dt * (3 + 30 * segReach * segReach))
      offset.x += (dragX * segReach - offset.x) * ease
      offset.y += (dragY * segReach - offset.y) * ease
      lagging = Math.max(lagging, Math.abs(offset.x) + Math.abs(offset.y))
    }
    if (
      !dragging &&
      Math.hypot(dragX, dragY) < 0.3 &&
      Math.hypot(vx, vy) < 2 &&
      lagging < 0.5
    ) {
      rest()
      return
    }
    renderDrag(dragX, dragY)
    loop.raf = requestAnimationFrame(simulate)
  }

  const controller: DragController = {
    move: (dx: number, dy: number): void => {
      if (!dragging) {
        return
      }
      targetX = baseX + dx
      targetY = baseY + dy
    },
    release: (): void => {
      dragging = false
    },
    start: (): boolean => {
      if (!settled && !dragging && Math.hypot(dragX, dragY) < 0.3) {
        return false
      }
      cancelAnimationFrame(loop.raf)
      settled = false
      dragging = true
      baseX = dragX
      targetX = dragX
      baseY = dragY
      targetY = dragY
      simLast = performance.now()
      loop.raf = requestAnimationFrame(simulate)
      return true
    },
  }

  return {
    controller,
    markSettled: (): void => {
      settled = true
    },
  }
}
