import type { ReactElement, ReactNode } from 'react'
import {
  Tooltip as AriaTooltip,
  Focusable,
  OverlayArrow,
  TooltipTrigger,
} from 'react-aria-components'

import styles from './styles.module.scss'

interface TooltipProps {
  children: ReactElement
  label: ReactNode
  'aria-label'?: string
}

export const Tooltip = function Tooltip({
  children,
  label,
  ...rest
}: Readonly<TooltipProps>): ReactElement {
  return (
    <TooltipTrigger closeDelay={0} delay={0}>
      <Focusable>
        <span>{children}</span>
      </Focusable>
      <AriaTooltip {...rest} className={styles.tooltip} offset={8}>
        <OverlayArrow className={styles.container}>
          <svg height={8} viewBox="0 0 8 8" width={8}>
            <path d="M0 8 L4 0 L8 8 Z" fill="currentColor" />
          </svg>
        </OverlayArrow>
        {label}
      </AriaTooltip>
    </TooltipTrigger>
  )
}
