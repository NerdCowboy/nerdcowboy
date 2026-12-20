import type { ComponentPropsWithoutRef, ReactElement } from 'react'
import { useCallback, useRef } from 'react'
import cx from 'classnames'

import moreCowbellSrc from '../../media/audio/gotta-have-more-cowbell-loud.m4a'
import { IconCowbell } from '../Icons'
import styles from './styles.module.scss'

type PhoneLinkProps = ComponentPropsWithoutRef<'a'> & {
  className?: string
}

export const PhoneLink = function PhoneLink({
  className,
  ...props
}: Readonly<PhoneLinkProps>): ReactElement {
  const hoverCountRef = useRef(0)
  const moreCowbellRef = useRef<HTMLAudioElement>(null)

  const gottaHaveMoreCowbell = useCallback(() => {
    hoverCountRef.current += 1
    if (hoverCountRef.current > 1) {
      const audio = moreCowbellRef.current
      if (audio !== null) {
        audio.play().catch(() => {
          /* autoplay blocked */
        })
      }
    }
  }, [])

  return (
    <>
      <audio ref={moreCowbellRef}>
        <source src={moreCowbellSrc} type="audio/mp4" />
        <track default kind="captions" label="Cowbell effect" srcLang="en" />
      </audio>
      <a
        href="tel:1-480-269-2355"
        className={cx(styles.phoneLink, className)}
        onClick={gottaHaveMoreCowbell}
        onMouseEnter={gottaHaveMoreCowbell}
        {...props}
      >
        <IconCowbell />
        <span className={styles.phoneNumber}>480-COWBELL</span>
      </a>
    </>
  )
}
