// @vitest-environment happy-dom
import type { ReactElement } from 'react'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { useContactForm } from './useContactForm'

const container = document.createElement('div')

// A bare form: a plain input (never aria-invalid) and the ref only when asked for.
// In .ts files react/function-component-definition demands a declaration, which func-style forbids.
// oxlint-disable-next-line eslint/func-style
function Harness({ withRef }: Readonly<{ withRef: boolean }>): ReactElement {
  const contact = useContactForm()
  let ref = null
  if (withRef) {
    ref = contact.formRef
  }
  return createElement(
    'form',
    { onSubmit: contact.handleSubmit, ref },
    createElement('input', { name: 'name' }),
    createElement(
      'button',
      { onClick: contact.applyEmailSuggestion, type: 'button' },
      `email:${contact.email}`
    )
  )
}

const present = <Value>(value: Value | null): Value => {
  if (value === null) {
    throw new Error('Missing element')
  }
  return value
}

const button = (): HTMLButtonElement =>
  present(container.querySelector('button'))

const setup = (withRef: boolean): void => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  document.body.append(container)
  const root = createRoot(container)
  act(() => {
    root.render(createElement(Harness, { withRef }))
  })
  onTestFinished(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
    vi.unstubAllGlobals()
  })
}

const submitEmptyForm = (): void => {
  act(() => {
    present(container.querySelector('form')).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    )
  })
}

describe('contact form hook focus handling', () => {
  it('leaves focus alone when the form ref is not attached', () => {
    setup(false)
    submitEmptyForm()
    expect(document.activeElement).toBe(document.body)
  })

  it('leaves focus alone when no field is marked invalid', () => {
    setup(true)
    submitEmptyForm()
    expect(document.activeElement).toBe(document.body)
  })
})

describe('contact form hook email suggestion', () => {
  it('keeps the email when there is no suggestion to apply', () => {
    setup(true)
    act(() => {
      button().click()
    })
    expect(button().textContent).toBe('email:')
  })
})
