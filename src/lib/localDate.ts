const DATE_PREFIX = /^(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})/u

const calendarDate = (value: string): Date | null => {
  const match = DATE_PREFIX.exec(value)
  if (match === null) {
    return null
  }
  const { groups } = match
  if (!groups) {
    return null
  }
  const year = Number(groups.year)
  const monthIndex = Number(groups.month) - 1
  const day = Number(groups.day)
  const date = new Date(year, monthIndex, day)
  if (date.getMonth() !== monthIndex || date.getDate() !== day) {
    throw new RangeError(`Invalid calendar date: ${value}`)
  }
  return date
}

/** Format a date's local calendar day as YYYY-MM-DD (independent of the build's UTC offset). */
export const formatLocalIsoDate = (date: Date): string =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')

/** Parse YYYY-MM-DD as a local calendar date (avoids the UTC off-by-one). */
export const parseLocalDate = (value: string): Date => {
  const date = calendarDate(value)
  if (date !== null) {
    return date
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.valueOf())) {
    throw new RangeError(`Invalid date: ${value}`)
  }
  return parsed
}
