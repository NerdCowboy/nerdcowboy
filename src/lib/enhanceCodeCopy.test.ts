// @vitest-environment happy-dom
import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { enhanceCodeCopy } from './enhanceCodeCopy'

type WriteText = (text: string) => Promise<void>

const flush = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

const status = (): Element | null =>
  document.querySelector('[data-code-copy-status]')

const statusText = (): string | null => {
  const region = status()
  if (region === null) {
    return null
  }
  return region.textContent
}

const copyButtons = (): Array<HTMLButtonElement> => [
  ...document.querySelectorAll<HTMLButtonElement>('.code-copy-button'),
]

const clickCopy = async (index = 0): Promise<HTMLButtonElement> => {
  const button = copyButtons()[index]
  button.click()
  await flush()
  return button
}

const setup = (
  html = [
    '<pre class="astro-code"><code>const a = 1</code></pre>',
    '<pre class="astro-code">plain text</pre>',
    '<pre class="other">not shiki</pre>',
  ].join('')
): ReturnType<typeof vi.fn<WriteText>> => {
  const writeText = vi.fn<WriteText>()
  writeText.mockResolvedValue()
  vi.useFakeTimers()
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  document.body.innerHTML = html
  onTestFinished(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  return writeText
}

describe('code copy buttons', () => {
  it('adds one labelled button to each Shiki block', () => {
    setup()
    enhanceCodeCopy()
    const [button] = copyButtons()
    expect(copyButtons()).toHaveLength(2)
    expect(button.type).toBe('button')
    expect(button.textContent).toBe('Copy')
    expect(button.getAttribute('aria-label')).toBe('Copy code to clipboard')
    expect(document.querySelectorAll('pre.code-block')).toHaveLength(2)
  })

  it('creates one empty status region up front', () => {
    setup()
    enhanceCodeCopy()
    expect(status()).toHaveProperty('className', 'visually-hidden')
    expect(statusText()).toBe('')
    expect(
      document.querySelector('[data-code-copy-status][role="status"]')
    ).toBe(status())
  })

  it('does not enhance a block twice or duplicate the live region', () => {
    setup()
    enhanceCodeCopy()
    enhanceCodeCopy()
    expect(copyButtons()).toHaveLength(2)
    expect(document.querySelectorAll('[data-code-copy-status]')).toHaveLength(1)
  })

  it('does nothing on pages without code blocks', () => {
    setup('<pre>no shiki</pre>')
    enhanceCodeCopy()
    expect(status()).toBeNull()
    expect(copyButtons()).toHaveLength(0)
  })
})

describe('copying code', () => {
  it('copies only the code element text, not the button label', async () => {
    const writeText = setup()
    enhanceCodeCopy()
    await clickCopy()
    expect(writeText).toHaveBeenCalledWith('const a = 1')
  })

  it('falls back to the whole pre text without a code element', async () => {
    const writeText = setup()
    enhanceCodeCopy()
    await clickCopy(1)
    expect(writeText).toHaveBeenCalledWith('plain textCopy')
  })

  it('confirms the copy on the button and in the status region', async () => {
    setup()
    enhanceCodeCopy()
    const button = await clickCopy()
    expect(button.textContent).toBe('Copied')
    expect(button.getAttribute('aria-label')).toBe('Copied')
    expect(statusText()).toBe('Code copied to clipboard')
  })

  it('resets the button and announcement after three seconds', async () => {
    setup()
    enhanceCodeCopy()
    const button = await clickCopy()
    vi.advanceTimersByTime(3000)
    expect(button.textContent).toBe('Copy')
    expect(button.getAttribute('aria-label')).toBe('Copy code to clipboard')
    expect(statusText()).toBe('')
  })

  it('keeps a newer announcement when an older one expires', async () => {
    const writeText = setup()
    enhanceCodeCopy()
    await clickCopy()
    vi.advanceTimersByTime(1000)
    writeText.mockRejectedValueOnce(new Error('denied'))
    await clickCopy(1)
    vi.advanceTimersByTime(2000)
    expect(statusText()).toBe('Copy failed')
    vi.advanceTimersByTime(1000)
    expect(statusText()).toBe('')
  })

  it('announces a failure and leaves the button alone', async () => {
    const writeText = setup()
    writeText.mockRejectedValue(new Error('denied'))
    enhanceCodeCopy()
    const button = await clickCopy()
    expect(statusText()).toBe('Copy failed')
    expect(button.textContent).toBe('Copy')
  })

  it('swallows errors from the failure announcement itself', async () => {
    const writeText = setup()
    writeText.mockRejectedValue(new Error('denied'))
    enhanceCodeCopy()
    const setTimeoutSpy = vi.fn<() => never>(() => {
      throw new Error('no timers')
    })
    vi.stubGlobal('setTimeout', setTimeoutSpy)
    await clickCopy()
    expect(setTimeoutSpy).toHaveBeenCalledOnce()
    expect(statusText()).toBe('Copy failed')
  })
})
