import { describe, expect, it } from 'vite-plus/test'

import {
  mdxToFeedHtml,
  prepareMdxForFeed,
  renderPostHtml,
} from './renderPostHtml'

const feedContext = {
  assets: {},
  pageUrl: 'https://nerdcowboy.com/blog/howdy/',
}

describe('mdx feed preparation', () => {
  it('strips top-level single-line and multi-line imports', () => {
    const body = [
      "import { CodePen } from '../components/CodePen'",
      "import '../styles.css'",
      'import {',
      '  a,',
      '  b,',
      "} from './things'",
      '',
      'Howdy',
    ].join('\n')
    expect(prepareMdxForFeed(body)).toBe('\nHowdy')
  })

  it('keeps import lines inside code fences', () => {
    const body = [
      '```js',
      "import React from 'react'",
      '```',
      '~~~~',
      'import x from "y"',
      '```',
      '~~~~',
    ].join('\n')
    expect(prepareMdxForFeed(body)).toBe(body)
  })

  it('does not close a fence on a marker followed by an info string', () => {
    const body = [
      '```md',
      '```js',
      "import x from 'y'",
      '```  ',
      "import z from 'w'",
      'After',
    ].join('\n')
    expect(prepareMdxForFeed(body)).toBe(
      ['```md', '```js', "import x from 'y'", '```  ', 'After'].join('\n')
    )
  })

  it('keeps everything after an unclosed fence as code', () => {
    const body = [
      'Before',
      '~~~',
      "import x from 'y'",
      '<CodePen codePenId="a" />',
    ].join('\n')
    expect(prepareMdxForFeed(body)).toBe(body)
  })

  it('keeps prose that merely starts with the word import', () => {
    expect(prepareMdxForFeed('important stuff')).toBe('important stuff')
  })

  it('swaps CodePen tags for iframes outside fences only', () => {
    const body = [
      '<CodePen codePenId="MWyOxOY" />',
      '```jsx',
      "<CodePen codePenId='abc' />",
      '```',
    ].join('\n')
    const [embed, ...rest] = prepareMdxForFeed(body).split('\n')
    expect(embed).toBe(
      '<iframe src="https://codepen.io/NerdCowboy/embed/MWyOxOY?default-tab=result" title="CodePen MWyOxOY" loading="lazy" width="100%" height="440" style="width:100%;height:440px;border:0"></iframe>'
    )
    expect(rest).toStrictEqual(['```jsx', "<CodePen codePenId='abc' />", '```'])
  })
})

describe('codepen feed embeds', () => {
  it('uses the title attribute in any order and escapes it', () => {
    expect(
      prepareMdxForFeed(
        '<CodePen title=\'Slide "in" & out\' codePenId="abNNKZe" />'
      )
    ).toContain(
      'src="https://codepen.io/NerdCowboy/embed/abNNKZe?default-tab=result" title="Slide &quot;in&quot; &amp; out"'
    )
  })
})

describe('mdx to feed html', () => {
  it('renders markdown with absolute image and link URLs', async () => {
    const html = await mdxToFeedHtml(
      '![Meme](./why-not-both.gif)\n\n[Contact](/contact/)',
      {
        assets: { 'why-not-both.gif': '/_astro/why-not-both.abc123.gif' },
        pageUrl: 'https://nerdcowboy.com/blog/pretty-vs-usable/',
      }
    )
    expect(html).toContain(
      'src="https://nerdcowboy.com/_astro/why-not-both.abc123.gif"'
    )
    expect(html).toContain('href="https://nerdcowboy.com/contact/"')
    expect(html).not.toMatch(/<\/?(?:html|body)/u)
  })
})

describe('post feed html', () => {
  it('renders the post body', async () => {
    await expect(
      renderPostHtml({ body: "import x from 'y'\n\n# Howdy" }, feedContext)
    ).resolves.toBe('<h1>Howdy</h1>\n')
  })

  it('renders an empty string for posts without a body', async () => {
    await expect(renderPostHtml({}, feedContext)).resolves.toBe('')
  })
})
