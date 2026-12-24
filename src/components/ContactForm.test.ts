import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vite-plus/test'

import { ContactForm } from './ContactForm'

const markup = renderToStaticMarkup(createElement(ContactForm))

describe('contact form server markup', () => {
  it('keeps the attributes Netlify needs to detect the form', () => {
    expect(markup).toContain('name="contact"')
    expect(markup).toContain('data-netlify="true"')
    expect(markup).toContain('data-netlify-honeypot="bot-field"')
  })

  it('includes the hidden form-name and honeypot inputs', () => {
    expect(markup).toMatch(
      /<input(?=[^>]*name="form-name")(?=[^>]*type="hidden")(?=[^>]*value="contact")[^>]*>/u
    )
    expect(markup).toMatch(/<input[^>]*name="bot-field"/u)
  })

  it('renders the name, email, and message fields', () => {
    expect(markup).toMatch(/<input[^>]*name="name"/u)
    expect(markup).toMatch(
      /<input(?=[^>]*name="email")(?=[^>]*type="email")[^>]*>/u
    )
    expect(markup).toMatch(/<textarea[^>]*name="message"/u)
  })

  it('leaves native validation on until hydration', () => {
    expect(markup.toLowerCase()).not.toContain('novalidate')
    expect(markup).not.toMatch(/\sdisabled/u)
  })
})
