import type { ReactElement } from 'react'
import React from 'react'
import cx from 'classnames'
import styles from './styles.module.scss'

type ButtonVariant =
  | 'default'
  | 'primary'
  | 'primaryOutline'
  | 'secondary'
  | 'light'
  | 'dark'
  | 'success'
  | 'warning'
  | 'danger'
  | 'dangerOutline'
  | 'info'

type ButtonProps = {
  children: React.ReactNode
  className?: string
  variant?: ButtonVariant
  isLink?: boolean | 'inline'
  size?: 'xsmall' | 'small' | 'medium' | 'large' | 'xlarge'
  type?: 'button' | 'submit' | 'reset'
  href?: string
  to?: string
} & Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'children' | 'className'
> &
  Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    'type' | 'children' | 'className'
  >

export const Button = React.forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  ButtonProps
>(function Button(
  {
    children,
    className,
    variant = 'default',
    isLink,
    type: buttonType = 'button',
    href,
    to,
    ...props
  }: Readonly<ButtonProps>,
  ref: React.ForwardedRef<HTMLButtonElement | HTMLAnchorElement>
): ReactElement {
  const classes = cx(
    styles.button,
    {
      [styles.primary]:
        isLink !== true && isLink !== 'inline' && variant === 'primary',
    },
    className
  )

  const inner = (
    <div className={classes}>
      <span className={styles.contentWrapper}>{children}</span>
    </div>
  )

  const linkHref = href ?? to
  if (typeof linkHref === 'string' && linkHref.length > 0) {
    const { type: _type, ...anchorProps } =
      props as React.AnchorHTMLAttributes<HTMLAnchorElement>
    return (
      <a
        className={styles.buttonContainer}
        href={linkHref}
        ref={ref as React.Ref<HTMLAnchorElement>}
        {...anchorProps}
      >
        {inner}
      </a>
    )
  }

  const { type: _propType, ...buttonProps } =
    props as React.ButtonHTMLAttributes<HTMLButtonElement>

  const buttonClassName = styles.buttonContainer
  const buttonRef = ref as React.Ref<HTMLButtonElement>

  if (buttonType === 'submit') {
    return (
      <button
        {...buttonProps}
        className={buttonClassName}
        ref={buttonRef}
        type="submit"
      >
        {inner}
      </button>
    )
  }

  if (buttonType === 'reset') {
    return (
      <button
        {...buttonProps}
        className={buttonClassName}
        ref={buttonRef}
        type="reset"
      >
        {inner}
      </button>
    )
  }

  return (
    <button
      {...buttonProps}
      className={buttonClassName}
      ref={buttonRef}
      type="button"
    >
      {inner}
    </button>
  )
})

Button.displayName = 'Button'
