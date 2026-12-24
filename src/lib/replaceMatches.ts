export type MatchGroups = Readonly<Partial<Record<string, string>>>

/** String.replaceAll with a single named-groups argument, so callers stay type-safe. */
export const replaceMatches = (
  input: string,
  pattern: Readonly<RegExp>,
  replacer: (groups: MatchGroups) => string
): string => {
  let output = ''
  let cursor = 0
  for (const match of input.matchAll(pattern)) {
    output += input.slice(cursor, match.index) + replacer(match.groups ?? {})
    cursor = match.index + match[0].length
  }
  return output + input.slice(cursor)
}
