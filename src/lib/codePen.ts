export const CODEPEN_HEIGHT_PX = 440
export const CODEPEN_HEIGHT_REM = '27.5rem'

export const codePenEmbedUrl = (codePenId: string): string =>
  `https://codepen.io/NerdCowboy/embed/${encodeURIComponent(codePenId)}?default-tab=result`

export const codePenTitle = (codePenId: string, title = ''): string => {
  const trimmed = title.trim()
  if (trimmed.length > 0) {
    return trimmed
  }
  return `CodePen ${codePenId}`
}
