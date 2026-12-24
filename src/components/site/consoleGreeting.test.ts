import { describe, expect, it, onTestFinished, vi } from 'vite-plus/test'

import { logConsoleGreeting } from './consoleGreeting'

describe('logConsoleGreeting', () => {
  it('logs the styled banner, then the styled howdy message', () => {
    const log = vi.fn<(message: string, style: string) => void>()
    vi.stubGlobal('console', { log })
    onTestFinished(() => {
      vi.unstubAllGlobals()
    })
    logConsoleGreeting()
    expect(log).toHaveBeenCalledTimes(2)
    const [[banner, bannerStyle], [message, messageStyle]] = log.mock.calls
    expect(banner).toMatch(/^%c\n[\s\S]*<nerd>cowboy/u)
    expect(bannerStyle).toContain('color:#b5482a')
    expect(message).toMatch(
      /^%cHowdy, pardner![\s\S]*https:\/\/github\.com\/NerdCowboy\/nerdcowboy[\s\S]*yeehaw/u
    )
    expect(messageStyle).toContain('color:#6b5f55')
  })
})
