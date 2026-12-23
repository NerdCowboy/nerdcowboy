// A tumbleweed element rolled across `container` with the full treatment:
// collisions with its neighbours, dust on every landing and along the trail,
// panned brush hits, and the wind bed held up for as long as it rolls.
import { puffDust } from './dust'
import { trackWidth } from './dom'
import { panFor } from './math'
import { playTumbleLanding, windDown, windUp } from './tumbleSound'
import type { TumbleState } from './tumbleweedRoll'
import { rollTumbleweed } from './tumbleweedRoll'

interface RollWeedOptions {
  // Scales landing volume, e.g. smaller weeds land softer.
  loudness?: number
  // Also runs when the roll is cancelled, exactly once.
  onEnd?: () => void
  onStart?: () => void
  // Defaults to translating, rotating, and squashing `weed` itself.
  render?: (state: TumbleState) => void
  size: number
  // Element whose width the weed crosses; defaults to `container`.
  widthOf?: HTMLElement
}

const weedTransform = ({ angle, sx, sy, x, y }: TumbleState): string =>
  `translate(${x.toFixed(1)}px, ${(-y).toFixed(1)}px) rotate(${angle.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`

export const rollWeedOn = (
  container: HTMLElement,
  weed: HTMLElement,
  { loudness = 1, onEnd, onStart, render, size, widthOf }: RollWeedOptions
): (() => void) => {
  const stage = trackWidth(widthOf ?? container)
  let windy = false
  const draw =
    render ??
    ((state: TumbleState): void => {
      weed.style.transform = weedTransform(state)
    })

  return rollTumbleweed({
    onEnd: () => {
      stage.stop()
      if (windy) {
        windDown()
      }
      if (onEnd) {
        onEnd()
      }
    },
    onImpact: (x, strength) => {
      puffDust(container, x, strength)
      playTumbleLanding(strength * loudness, panFor(x, stage.width()))
    },
    onStart: () => {
      windy = true
      windUp()
      if (onStart) {
        onStart()
      }
    },
    onTrail: (x) => {
      puffDust(container, x, 0.15)
    },
    plane: container,
    render: draw,
    size,
    width: stage.width,
  })
}
