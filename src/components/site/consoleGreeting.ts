const BANNER = [
  '%c',
  '          .-""""""-.',
  String.raw`         /  \    /  \ `,
  String.raw`   _____|____\__/____|_____`,
  '  (________________________)',
  '',
  '        <nerd>cowboy',
  '',
].join('\n')

const MESSAGE =
  '%cHowdy, pardner! Pokin’ around under the hood? The whole ranch is open source:\nhttps://github.com/NerdCowboy/nerdcowboy\n\nPsst… try typin’ “yeehaw” anywhere on the page.'

// Fixed colours: DevTools has its own light/dark theme, independent of the site's.
export const logConsoleGreeting = (): void => {
  // oxlint-disable-next-line no-console
  console.log(
    BANNER,
    'color:#b5482a;font-weight:700;font-family:ui-monospace,monospace'
  )
  // oxlint-disable-next-line no-console
  console.log(
    MESSAGE,
    'color:#6b5f55;font-family:ui-sans-serif,system-ui;line-height:1.5'
  )
}
