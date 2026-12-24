// Per-prefix counters, so ids are unique within a rendered page. The counters
// live for the whole build, so the numbers themselves aren't stable.
const counts = new Map<string, number>()

export const nextId = (prefix: string): string => {
  const count = (counts.get(prefix) ?? 0) + 1
  counts.set(prefix, count)
  return `${prefix}-${count}`
}
