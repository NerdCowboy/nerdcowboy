import type { ReactElement } from 'react'

interface CodePenProps {
  readonly codePenId: string
}

const codePenFrameStyle = {
  border: 0,
  height: 400,
  width: '100%',
} as const

export const CodePen = function CodePen({
  codePenId,
}: Readonly<CodePenProps>): ReactElement {
  return (
    <iframe
      allowFullScreen
      loading="lazy"
      sandbox="allow-scripts allow-popups"
      src={`https://codepen.io/embed/${codePenId}?default-tab=result`}
      style={codePenFrameStyle}
      title={`CodePen ${codePenId}`}
    />
  )
}
