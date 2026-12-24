export const TAU = Math.PI * 2

export const between = (min: number, max: number): number =>
  min + Math.random() * (max - min)

export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value))

export const clamp01 = (value: number): number => clamp(value, 0, 1)

export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3

export const smooth = (t: number): number => t * t * (3 - 2 * t)

// Normalizes an angle in radians to (-π, π].
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

// Stereo pan for a point `x` across a stage `width` px wide, in [-1, 1].
export const panFor = (x: number, width: number): number => {
  if (width <= 0) {
    return 0
  }
  return clamp((x / width) * 2 - 1, -1, 1)
}

export const prefersReducedMotion = (): boolean =>
  globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches

export const pixelRatio = (): number =>
  Math.min(2, globalThis.devicePixelRatio || 1)
