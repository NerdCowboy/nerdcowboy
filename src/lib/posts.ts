interface DatedEntry {
  data: { date: Date }
  id: string
}

export interface AdjacentPost<Entry> {
  entry: Entry
  label: string
  position: number
}

export const formatPostDate = (date: Date): string =>
  date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

export const splitTags = (tags: string | null | undefined): Array<string> => {
  if (typeof tags !== 'string') {
    return []
  }
  return tags
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0)
}

export const sortByDateDesc = <Entry extends DatedEntry>(
  entries: ReadonlyArray<Entry>
): Array<Entry> =>
  entries.toSorted(
    (left, right) =>
      right.data.date.valueOf() - left.data.date.valueOf() ||
      left.id.localeCompare(right.id)
  )

/** The older post after this one, or the newer one when this is the oldest. */
export const pickNextPost = <Entry extends { id: string }>(
  sortedEntries: ReadonlyArray<Entry>,
  id: string
): AdjacentPost<Entry> | null => {
  const index = sortedEntries.findIndex((entry) => entry.id === id)
  if (index === -1) {
    return null
  }
  if (index < sortedEntries.length - 1) {
    return {
      entry: sortedEntries[index + 1],
      label: 'Next post',
      position: index + 2,
    }
  }
  if (index > 0) {
    return {
      entry: sortedEntries[index - 1],
      label: 'Newer post',
      position: index,
    }
  }
  return null
}
