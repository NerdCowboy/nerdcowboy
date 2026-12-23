import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vite-plus/test'

import { LogoEmblem, LogoText } from './brand'

describe('logo emblem', () => {
  it('renders the emblem svg with the given class', () => {
    const markup = renderToStaticMarkup(
      createElement(LogoEmblem, { className: 'logo' })
    )
    expect(markup).toMatch(/^<svg class="logo" data-name="Nerd Cowboy"/u)
    expect(markup).toContain('class="lr-emblem-hat"')
  })

  it('wires each clip path to a url-safe id', () => {
    const markup = renderToStaticMarkup(createElement(LogoEmblem))
    const ids = [...markup.matchAll(/<clipPath id="(?<id>[^"]+)"/gu)].map(
      ({ groups = {} }) => groups.id
    )
    expect(ids).toHaveLength(2)
    for (const id of ids) {
      expect(id).toMatch(/^lr-emblem-[\w-]+-(?:hat|face)-cut$/u)
      expect(markup).toContain(`clip-path="url(#${id})"`)
    }
  })
})

describe('logo text', () => {
  it('renders the wordmark svg with the given class', () => {
    const markup = renderToStaticMarkup(
      createElement(LogoText, { className: 'wordmark' })
    )
    expect(markup).toMatch(/^<svg class="wordmark"/u)
    expect(markup).toContain('<circle')
  })
})
