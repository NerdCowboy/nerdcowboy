const COPY_LABEL = 'Copy'
const COPIED_LABEL = 'Copied'
const RESET_MS = 3000

const markCopied = (button: HTMLButtonElement): void => {
  button.textContent = COPIED_LABEL
  globalThis.setTimeout(() => {
    button.textContent = COPY_LABEL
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
    /* clipboard blocked */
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
  button.setAttribute('aria-label', 'Copy code to clipboard')

  button.addEventListener('click', () => {
    copyText(codeTextFromPre(pre), button).catch(() => {
      /* ignored */
    })
  })

  pre.append(button)
}

/** Adds one-click copy buttons to Shiki-highlighted code blocks. */
export const enhanceCodeCopy = (): void => {
  const blocks = [...document.querySelectorAll('pre.astro-code')].filter(
    (node): node is HTMLElement => node.nodeType === Node.ELEMENT_NODE
  )
  for (const pre of blocks) {
    attachCopyButton(pre)
  }
}
