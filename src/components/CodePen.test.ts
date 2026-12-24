import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vite-plus/test'

import { CodePen } from './CodePen'
import { mdxComponents } from './mdx-components'

describe('codepen embed', () => {
  it('renders a lazy, sandboxed iframe for the pen', () => {
    const markup = renderToStaticMarkup(
      createElement(CodePen, { codePenId: 'MWyOxOY' })
    )
    expect(markup).toContain(
      'src="https://codepen.io/NerdCowboy/embed/MWyOxOY?default-tab=result"'
    )
    expect(markup).toContain('title="CodePen MWyOxOY"')
    expect(markup).toContain('loading="lazy"')
    expect(markup).toContain(
      'sandbox="allow-scripts allow-same-origin allow-popups"'
    )
    expect(markup).toContain('style="border:0;height:27.5rem;width:100%"')
  })

  it('uses a trimmed custom title', () => {
    expect(
      renderToStaticMarkup(
        createElement(CodePen, { codePenId: 'abc', title: '  Sliding links ' })
      )
    ).toContain('title="Sliding links"')
  })
})

describe('mdx components', () => {
  it('exposes the CodePen embed to MDX', () => {
    expect(mdxComponents).toStrictEqual({ CodePen })
  })
})
