import { describe, expect, it } from 'vite-plus/test'

import {
  canSubmitContactForm,
  encodeFormBody,
  isValidEmail,
} from './contactForm'

describe('contact form email checks', () => {
  it('accepts a normal address', () => {
    expect(isValidEmail('brent@nerdcowboy.com')).toBe(true)
  })

  it('rejects empty and malformed addresses', () => {
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('not-an-email')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
    expect(isValidEmail('a @b.com')).toBe(false)
  })
})

describe('contact form submit gate', () => {
  it('requires name, message, and a valid email', () => {
    expect(
      canSubmitContactForm({
        email: 'brent@nerdcowboy.com',
        message: 'Howdy',
        name: 'Brent',
      })
    ).toBe(true)

    expect(
      canSubmitContactForm({
        email: 'nope',
        message: 'Howdy',
        name: 'Brent',
      })
    ).toBe(false)

    expect(
      canSubmitContactForm({
        email: 'brent@nerdcowboy.com',
        message: '',
        name: 'Brent',
      })
    ).toBe(false)

    expect(
      canSubmitContactForm({
        email: 'brent@nerdcowboy.com',
        message: 'Howdy',
        name: '',
      })
    ).toBe(false)
  })
})

describe('contact form body encoding', () => {
  it('encodes keys and values for Netlify Forms', () => {
    expect(
      encodeFormBody({
        email: 'a@b.com',
        'form-name': 'contact',
        message: 'hi & bye',
        name: 'Brent Larson',
      })
    ).toBe(
      'email=a%40b.com&form-name=contact&message=hi%20%26%20bye&name=Brent%20Larson'
    )
  })
})
