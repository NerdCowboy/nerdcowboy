export interface Body {
  k: number
  mass: number
  onBump: (hitX: number, strength: number) => void
  plane: Element | null
  radius: number
  vx: number
  vy: number
  x: number
  y: number
}

// Elastic-ish bounce between two overlapping weeds on the same plane.
export const collide = (a: Body, b: Body): void => {
  const dx = b.x + b.radius - (a.x + a.radius)
  const dy = b.y + b.radius - (a.y + a.radius)
  const dist = Math.hypot(dx, dy)
  const minDist = (a.radius + b.radius) * 0.88
  if (dist <= 0.001 || dist >= minDist) {
    return
  }

  const nx = dx / dist
  const ny = dy / dist
  const overlap = minDist - dist
  const totalMass = a.mass + b.mass
  a.x -= nx * overlap * (b.mass / totalMass)
  a.y = Math.max(0, a.y - ny * overlap * (b.mass / totalMass))
  b.x += nx * overlap * (a.mass / totalMass)
  b.y = Math.max(0, b.y + ny * overlap * (a.mass / totalMass))

  const relVn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
  if (relVn >= 0) {
    return
  }

  const restitution = 0.62
  const impulse = (-(1 + restitution) * relVn) / (1 / a.mass + 1 / b.mass)
  a.vx -= (impulse * nx) / a.mass
  a.vy -= (impulse * ny) / a.mass
  b.vx += (impulse * nx) / b.mass
  b.vy += (impulse * ny) / b.mass

  // A little upward hop so colliding weeds jostle over each other.
  const hop = Math.abs(relVn) * 0.28
  a.vy += hop * (b.mass / totalMass)
  b.vy += hop * (a.mass / totalMass)

  const speed = Math.abs(relVn)
  const hitX = a.x + a.radius + nx * a.radius
  if (speed > 35 * a.k) {
    a.onBump(hitX, Math.min(0.85, speed / (420 * a.k)))
  }
  if (speed > 35 * b.k) {
    b.onBump(hitX, Math.min(0.85, speed / (420 * b.k)))
  }
}
