import type { ReactElement } from 'react'
import { BorderRounded, BorderStrap } from '../svgs'
import { IconGithub, IconLinkedIn, IconX } from '../Icons'
import { LogoEmblem, LogoText } from '../brand'
import { PhoneLink } from '../PhoneLink'
import { Tooltip } from '../Tooltip'
import { VisuallyHidden } from 'react-aria-components'
import cx from 'classnames'
import styles from './styles.module.scss'

interface NavProps {
  currentPath?: string
}

const normalizePath = (path: string): string => {
  if (path.length > 1 && path.endsWith('/')) {
    return path
  }
  if (path === '/') {
    return path
  }
  return `${path}/`
}

export const Nav = function Nav({
  currentPath = '/',
}: Readonly<NavProps>): ReactElement {
  const path = normalizePath(currentPath)

  const activeClass = (href: string): string => {
    if (path === normalizePath(href)) {
      return styles.isActive
    }
    return ''
  }

  return (
    <div className={styles.navContainer}>
      <div className={styles.header}>
        <div className={styles.topRow}>
          <PhoneLink className={styles.socialLink} />

          <ul className={styles.social}>
            <li>
              <Tooltip aria-label="Go to my X" label="X">
                <a
                  className={styles.socialLink}
                  href="https://x.com/NerdCowboy"
                  title="X"
                >
                  <IconX className={styles.socialIcon} />
                </a>
              </Tooltip>
            </li>
            <li>
              <Tooltip aria-label="Go to my GitHub" label="Github">
                <a
                  className={styles.socialLink}
                  href="https://github.com/NerdCowboy"
                  title="Github"
                >
                  <IconGithub className={styles.socialIcon} />
                </a>
              </Tooltip>
            </li>
            <li>
              <Tooltip aria-label="Go to my LinkedIn" label="LinkedIn">
                <a
                  className={styles.socialLink}
                  href="https://www.linkedin.com/in/nerdcowboy/"
                  title="LinkedIn"
                >
                  <IconLinkedIn className={styles.socialIcon} />
                </a>
              </Tooltip>
            </li>
          </ul>
        </div>
      </div>

      <nav>
        <ul className={styles.nav}>
          <li className={styles.logoContainer}>
            <LogoEmblem className={styles.logoPlaceholder} />
            <div className={styles.topBorderWrapper}>
              <div className={styles.topBorder}>
                <BorderStrap />
                <BorderRounded
                  className={cx(styles.borderRounded, styles.isRight)}
                />
                <BorderStrap side="right" />
              </div>
              <a className={cx(styles.logoLink, activeClass('/'))} href="/">
                <LogoEmblem className={styles.logo} />
                <VisuallyHidden>Home</VisuallyHidden>
              </a>
              <div className={styles.topBorder}>
                <BorderRounded
                  className={cx(styles.borderRounded, styles.isLeft)}
                  side="right"
                />
                <BorderStrap className={styles.isRight} side="right" />
              </div>
            </div>
          </li>
          <li>
            <a className={activeClass('/about/')} href="/about/">
              <span>About</span>
            </a>
          </li>
          <li>
            <a className={activeClass('/blog/')} href="/blog/">
              <span>Blog</span>
            </a>
          </li>
          <li>
            <a className={activeClass('/uses/')} href="/uses/">
              <span>Uses</span>
            </a>
          </li>
          <li>
            <a className={activeClass('/contact/')} href="/contact/">
              <span>Contact</span>
            </a>
          </li>
        </ul>

        <div className={styles.bottomBorderWrapper}>
          <div className={styles.bottomBorder} />
          <a className={styles.logoTextLink} href="/" tabIndex={-1}>
            <LogoText className={styles.logoText} />
          </a>
          <div className={cx(styles.bottomBorder, styles.isRight)} />
        </div>
      </nav>
    </div>
  )
}
