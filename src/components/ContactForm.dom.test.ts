// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import {
  NETWORK_ERROR_MESSAGE,
  SUBMIT_FAILED_MESSAGE,
} from '../lib/contactForm'
import { ContactForm } from './ContactForm'

type Field = HTMLInputElement | HTMLTextAreaElement
type Fetch = (url: string, init: RequestInit) => Promise<Response>

const container = document.createElement('div')

const present = <Value>(value: Value | null): Value => {
  if (value === null) {
    throw new Error('Missing element')
  }
  return value
}

const form = (): HTMLFormElement => present(container.querySelector('form'))
const field = (name: string): Field =>
  present(container.querySelector<Field>(`[name="${name}"]`))
const submitButton = (): HTMLButtonElement =>
  present(container.querySelector<HTMLButtonElement>('button[type="submit"]'))
const errorRegion = (name: string): Element =>
  present(container.querySelector(`#${name}-error`))
const errorText = (name: string): string => errorRegion(name).textContent
const liveness = (name: string): string | null =>
  errorRegion(name).getAttribute('aria-live')
const alertText = (): string | null => {
  const alert = container.querySelector('[role="alert"]')
  if (alert === null) {
    return null
  }
  return alert.textContent
}

const typeInto = (name: string, value: string): void => {
  const target = field(name)
  act(() => {
    // The prototype setter bypasses React's value tracker, like real typing.
    Reflect.set(Object.getPrototypeOf(target), 'value', value, target)
    target.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const focus = (name: string): void => {
  act(() => {
    field(name).focus()
    field(name).dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
  })
}

const blur = (name: string): void => {
  act(() => {
    field(name).blur()
    field(name).dispatchEvent(new FocusEvent('focusout', { bubbles: true }))
  })
}

/** Dispatches a submit and reports whether the native POST was prevented. */
const submit = (): boolean => {
  let allowed = true
  act(() => {
    allowed = form().dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    )
  })
  return !allowed
}

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
  })
}

const fillValidForm = (): void => {
  typeInto('name', '  Brent ')
  typeInto('email', 'brent@example.com')
  typeInto('message', 'Howdy!')
}

const setup = (): {
  assign: ReturnType<typeof vi.fn<(url: string) => void>>
  fetchSpy: ReturnType<typeof vi.fn<Fetch>>
} => {
  const fetchSpy = vi.fn<Fetch>()
  const assign = vi.fn<(url: string) => void>()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', fetchSpy)
  vi.stubGlobal('location', { assign })
  document.body.append(container)
  const root = createRoot(container)
  act(() => {
    root.render(createElement(ContactForm))
  })
  onTestFinished(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
    vi.unstubAllGlobals()
  })
  return { assign, fetchSpy }
}

describe('hydrated contact form', () => {
  it('switches to custom validation once hydrated', () => {
    setup()
    expect(form().noValidate).toBe(true)
    expect(submitButton().textContent).toBe('Send Message')
  })

  it('only makes the focused field error region live', () => {
    setup()
    focus('name')
    expect([liveness('name'), liveness('email')]).toStrictEqual([
      'polite',
      'off',
    ])
    focus('message')
    expect([liveness('name'), liveness('message')]).toStrictEqual([
      'off',
      'polite',
    ])
    blur('message')
    expect(liveness('message')).toBe('off')
  })

  it('flags name and message once they are edited back to blank', () => {
    setup()
    typeInto('name', 'B')
    typeInto('message', 'Hi')
    expect(field('name').getAttribute('aria-invalid')).toBe('false')
    typeInto('name', '   ')
    typeInto('message', '')
    expect(field('name').getAttribute('aria-invalid')).toBe('true')
    expect(errorText('name')).toContain('You got a name there, pardner?')
    expect(errorText('message')).toContain('Got something to say?')
  })
})

describe('email validation', () => {
  it('waits for blur before judging the email', () => {
    setup()
    focus('email')
    typeInto('email', 'nope')
    expect(errorText('email')).toBe('')
    blur('email')
    expect(field('email').getAttribute('aria-invalid')).toBe('true')
    expect(errorText('email')).toContain('Slow down there, pardner!')
    expect(liveness('email')).toBe('off')
  })

  it('hides the error again while the email is being retyped', () => {
    setup()
    typeInto('email', 'nope')
    blur('email')
    typeInto('email', 'nope@')
    expect(errorText('email')).toBe('')
  })

  it('does not validate an untouched email on blur', () => {
    setup()
    focus('email')
    blur('email')
    expect(field('email').getAttribute('aria-invalid')).toBe('false')
  })

  it('offers and applies a typo suggestion for valid emails', () => {
    setup()
    typeInto('email', 'brent@gmial.com')
    blur('email')
    const suggestion = present(
      container.querySelector<HTMLButtonElement>('button[type="button"]')
    )
    expect(suggestion.textContent).toBe('Did you mean brent@gmail.com?')
    act(() => {
      suggestion.click()
    })
    expect(field('email').value).toBe('brent@gmail.com')
  })
})

describe('submitting an invalid form', () => {
  it('blocks the POST and focuses the first invalid field', () => {
    const { fetchSpy } = setup()
    expect(submit()).toBe(true)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(field('name'))
  })

  it('shows every field error at once', () => {
    setup()
    submit()
    expect(
      ['name', 'email', 'message'].map((name) =>
        field(name).getAttribute('aria-invalid')
      )
    ).toStrictEqual(['true', 'true', 'true'])
    expect(errorText('email')).toContain('valid email address')
  })

  it('focuses the email when only the email is wrong', () => {
    setup()
    typeInto('name', 'Brent')
    typeInto('email', 'brent@')
    typeInto('message', 'Howdy')
    submit()
    expect(document.activeElement).toBe(field('email'))
  })
})

describe('submitting a valid form', () => {
  it('posts the trimmed fields and goes to the thank-you page', async () => {
    const { assign, fetchSpy } = setup()
    fetchSpy.mockResolvedValue(new Response(null, { status: 200 }))
    fillValidForm()
    expect(submit()).toBe(true)
    expect(fetchSpy).toHaveBeenCalledWith('/', {
      body: 'form-name=contact&bot-field=&name=Brent&email=brent%40example.com&message=Howdy%21',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      method: 'POST',
    })
    await settle()
    expect(assign).toHaveBeenCalledWith('/contact/thanks/')
  })

  it('shows a busy button and ignores repeat submits', async () => {
    const { assign, fetchSpy } = setup()
    const pending = Promise.withResolvers<Response>()
    fetchSpy.mockReturnValue(pending.promise)
    fillValidForm()
    submit()
    submit()
    expect(fetchSpy).toHaveBeenCalledOnce()
    expect(submitButton().textContent).toBe('Sending…')
    expect(submitButton().getAttribute('aria-busy')).toBe('true')
    pending.resolve(new Response(null, { status: 200 }))
    await settle()
    expect(assign).toHaveBeenCalledOnce()
  })

  it('reports a failed response and allows another try', async () => {
    const { assign, fetchSpy } = setup()
    fetchSpy.mockResolvedValue(new Response(null, { status: 500 }))
    fillValidForm()
    submit()
    await settle()
    expect(alertText()).toContain(SUBMIT_FAILED_MESSAGE)
    expect(submitButton().textContent).toBe('Send Message')
    expect(assign).not.toHaveBeenCalled()

    submit()
    expect(alertText()).toBeNull()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('reports a network error when leaving the page fails', async () => {
    const { assign, fetchSpy } = setup()
    fetchSpy.mockResolvedValue(new Response(null, { status: 200 }))
    assign.mockImplementation(() => {
      throw new Error('navigation blocked')
    })
    fillValidForm()
    submit()
    await settle()
    expect(alertText()).toContain(NETWORK_ERROR_MESSAGE)
    expect(submitButton().getAttribute('aria-busy')).toBe('false')
  })
})
