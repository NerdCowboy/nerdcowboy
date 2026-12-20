import type { ReactElement } from 'react'
import cx from 'classnames'

import styles from './styles.module.scss'

interface BorderRoundedProps {
  side?: 'left' | 'right'
  className?: string
}

export const BorderRounded = function BorderRounded({
  side = 'left',
  className,
}: Readonly<BorderRoundedProps>): ReactElement {
  return (
    <svg
      className={cx(
        styles.borderRounded,
        { [styles.isRightSide]: side === 'right' },
        className
      )}
      viewBox="0 0 6 11"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5.573 0a25.236 25.236 0 00.19 11.03H.007V.008L5.573.001z"
        fill="currentColor"
        fillRule="evenodd"
      />
    </svg>
  )
}
