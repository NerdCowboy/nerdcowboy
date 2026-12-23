import { describe, expect, it } from 'vite-plus/test'

import {
  canSubmitContactForm,
  encodeFormData,
  firstInvalidField,
  hasText,
  isValidEmail,
  NETWORK_ERROR_MESSAGE,
  planSubmit,
  sendContactForm,
  SUBMIT_FAILED_MESSAGE,
  toContactField,
} from './contactForm'

describe('contact form email checks', () => {
  it('accepts a normal address', () => {
    expect(isValidEmail('brent@nerdcowboy.com')).toBe(true)
  })

  it('accepts an address with surrounding whitespace', () => {
    expect(isValidEmail('  brent@nerdcowboy.com ')).toBe(true)
  })

  it('rejects empty and malformed addresses', () => {
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('   ')).toBe(false)
    expect(isValidEmail('not-an-email')).toBe(false)
    expect(isValidEmail('a@b')).toBe(false)
    expect(isValidEmail('a @b.com')).toBe(false)
  })
})

describe('contact form text checks', () => {
  it('treats whitespace-only values as empty', () => {
    expect(hasText('')).toBe(false)
    expect(hasText(' \n\t ')).toBe(false)
    expect(hasText(' Howdy ')).toBe(true)
  })
})

describe('contact form submit gate', () => {
  const valid = {
    email: 'brent@nerdcowboy.com',
    message: 'Howdy',
    name: 'Brent',
  }

  it('requires name, message, and a valid email', () => {
    expect(canSubmitContactForm(valid)).toBe(true)
    expect(canSubmitContactForm({ ...valid, email: 'nope' })).toBe(false)
    expect(canSubmitContactForm({ ...valid, message: '' })).toBe(false)
    expect(canSubmitContactForm({ ...valid, name: '' })).toBe(false)
  })

  it('rejects whitespace-only name and message', () => {
    expect(canSubmitContactForm({ ...valid, name: '   ' })).toBe(false)
    expect(canSubmitContactForm({ ...valid, message: '\n\n ' })).toBe(false)
  })
})

describe('contact form body encoding', () => {
  it('encodes every text field, including the honeypot', () => {
    const formData = new FormData()
    formData.append('form-name', 'contact')
    formData.append('bot-field', '')
    formData.append('name', 'Brent Larson')
    formData.append('email', 'a@b.com')
    formData.append('message', 'hi & bye')
    expect(encodeFormData(formData)).toBe(
      'form-name=contact&bot-field=&name=Brent+Larson&email=a%40b.com&message=hi+%26+bye'
    )
  })

  it('trims the name, email, and message only', () => {
    const formData = new FormData()
    formData.append('bot-field', ' ')
    formData.append('name', '  Brent ')
    formData.append('email', ' a@b.com\n')
    formData.append('message', '\n hi \n')
    expect(encodeFormData(formData)).toBe(
      'bot-field=+&name=Brent&email=a%40b.com&message=hi'
    )
  })

  it('skips file entries', () => {
    const formData = new FormData()
    formData.append('name', 'Brent')
    formData.append('upload', new Blob(['x']), 'x.txt')
    expect(encodeFormData(formData)).toBe('name=Brent')
  })
})

describe('contact form submit planning', () => {
  const valid = {
    email: 'brent@nerdcowboy.com',
    message: 'Howdy',
    name: 'Brent',
  }

  it('sends valid values', () => {
    expect(planSubmit(valid, false)).toStrictEqual({ kind: 'send' })
  })

  it('blocks invalid submits and points at the first bad field in form order', () => {
    expect(
      planSubmit({ email: 'nope', message: '', name: '' }, false)
    ).toStrictEqual({ field: 'name', kind: 'invalid' })
    expect(
      planSubmit({ ...valid, email: 'nope', message: '' }, false)
    ).toStrictEqual({ field: 'email', kind: 'invalid' })
    expect(planSubmit({ ...valid, message: ' ' }, false)).toStrictEqual({
      field: 'message',
      kind: 'invalid',
    })
    expect(firstInvalidField(valid)).toBeNull()
  })

  it('ignores a second submit while one is in flight', () => {
    expect(planSubmit(valid, true)).toStrictEqual({ kind: 'busy' })
    expect(planSubmit({ ...valid, name: '' }, true)).toStrictEqual({
      kind: 'busy',
    })
  })

  it('maps field names to contact fields', () => {
    expect(toContactField('email')).toBe('email')
    expect(toContactField('bot-field')).toBeNull()
  })
})

const postFails = async (): Promise<{ ok: boolean }> =>
  await Promise.resolve({ ok: false })
const postRejects = async (): Promise<{ ok: boolean }> =>
  await Promise.reject(new TypeError('offline'))

describe('contact form sending', () => {
  it('resolves to null when the post succeeds', async () => {
    const bodies: Array<string> = []
    const post = async (body: string): Promise<{ ok: boolean }> => {
      bodies.push(body)
      return await Promise.resolve({ ok: true })
    }
    await expect(sendContactForm('name=Brent', post)).resolves.toBeNull()
    expect(bodies).toStrictEqual(['name=Brent'])
  })

  it('reports a failed response', async () => {
    await expect(sendContactForm('', postFails)).resolves.toBe(
      SUBMIT_FAILED_MESSAGE
    )
  })

  it('reports a network error when the post rejects', async () => {
    await expect(sendContactForm('', postRejects)).resolves.toBe(
      NETWORK_ERROR_MESSAGE
    )
  })
})
