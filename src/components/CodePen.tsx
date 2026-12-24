import type { ReactElement } from 'react'

import {
  CODEPEN_HEIGHT_REM,
  codePenEmbedUrl,
  codePenTitle,
} from '../lib/codePen'

interface CodePenProps {
  readonly codePenId: string
  readonly title?: string
}

const codePenFrameStyle = {
  border: 0,
  height: CODEPEN_HEIGHT_REM,
  width: '100%',
} as const

export const CodePen = function CodePen({
  codePenId,
  title = '',
}: Readonly<CodePenProps>): ReactElement {
  return (
    <iframe
      allowFullScreen
      loading="lazy"
      // Cross-origin CodePen embed needs allow-same-origin for its own codepen.io origin
      // (cannot access nerdcowboy.com); without it CodePen shows a warning banner.
      // oxlint-disable-next-line react/iframe-missing-sandbox
      sandbox="allow-scripts allow-same-origin allow-popups"
      src={codePenEmbedUrl(codePenId)}
      style={codePenFrameStyle}
      title={codePenTitle(codePenId, title)}
    />
  )
}
