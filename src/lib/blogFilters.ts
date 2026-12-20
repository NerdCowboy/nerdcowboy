/** True when a blog collection id is not under the drafts folder. */
export const isPublishedBlogId = (id: string): boolean =>
  !id.startsWith('drafts/')
