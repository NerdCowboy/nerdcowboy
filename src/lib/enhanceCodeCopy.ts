const COPY_LABEL = 'Copy'
const COPY_ACCESSIBLE_LABEL = 'Copy code to clipboard'
const COPIED_LABEL = 'Copied'
const COPIED_ANNOUNCEMENT = 'Code copied to clipboard'
const FAILED_ANNOUNCEMENT = 'Copy failed'
const RESET_MS = 3000

const liveRegion = (): HTMLElement => {
  const existing = document.querySelector<HTMLElement>(
    '[data-code-copy-status]'
  )
  if (existing) {
    return existing
  }
  const region = document.createElement('span')
  region.className = 'visually-hidden'
  region.dataset.codeCopyStatus = ''
  region.setAttribute('role', 'status')
  document.body.append(region)
  return region
}

const announce = (message: string): void => {
  const region = liveRegion()
  region.textContent = message
  globalThis.setTimeout(() => {
    if (region.textContent === message) {
      region.textContent = ''
    }
  }, RESET_MS)
}

const markCopied = (button: HTMLButtonElement): void => {
  button.textContent = COPIED_LABEL
  button.setAttribute('aria-label', COPIED_LABEL)
  announce(COPIED_ANNOUNCEMENT)
  globalThis.setTimeout(() => {
    button.textContent = COPY_LABEL
    button.setAttribute('aria-label', COPY_ACCESSIBLE_LABEL)
  }, RESET_MS)
}

const codeTextFromPre = (pre: HTMLElement): string => {
  const code = pre.querySelector('code')
  if (code) {
    return code.textContent
  }
  return pre.textContent
}

const copyText = async (
  text: string,
  button: HTMLButtonElement
): Promise<void> => {
  const { clipboard } = navigator
  try {
    await clipboard.writeText(text)
    markCopied(button)
  } catch {
    announce(FAILED_ANNOUNCEMENT)
  }
}

const attachCopyButton = (pre: HTMLElement): void => {
  if (pre.dataset.copyEnhanced === 'true') {
    return
  }
  pre.dataset.copyEnhanced = 'true'
  pre.classList.add('code-block')

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'code-copy-button'
  button.textContent = COPY_LABEL
  button.setAttribute('aria-label', COPY_ACCESSIBLE_LABEL)

  button.addEventListener('click', () => {
    copyText(codeTextFromPre(pre), button).catch(() => {
      /* ignored */
    })
  })

  pre.append(button)
}

/** Adds one-click copy buttons to Shiki-highlighted code blocks. */
export const enhanceCodeCopy = (): void => {
  const blocks = document.querySelectorAll<HTMLElement>('pre.astro-code')
  if (blocks.length === 0) {
    return
  }
  // Live regions must exist before their text changes or screen readers may miss the first announcement.
  liveRegion()
  for (const pre of blocks) {
    attachCopyButton(pre)
  }
}
