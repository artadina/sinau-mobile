import type { ForumPage, ForumPost } from '../api/forum';

export type ForumAccessMode = 'locked' | 'read-only' | 'open';

export function parseForumPage<T>(value: unknown): ForumPage<T> | null {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('data' in value) ||
    !Array.isArray(value.data)
  ) {
    return null;
  }
  return value as ForumPage<T>;
}

export function forumPageHasMore<T>(
  page: ForumPage<T>,
  requestedPage: number
) {
  if (page.links?.next !== undefined) return page.links.next !== null;
  if (page.meta?.last_page !== undefined) {
    return requestedPage < page.meta.last_page;
  }
  return page.data.length >= (page.meta?.per_page ?? 15);
}

export function getForumAccessMode({
  preTestComplete,
  archived,
  serverLocked,
}: {
  preTestComplete: boolean;
  archived: boolean;
  serverLocked: boolean;
}): ForumAccessMode {
  if (!preTestComplete || serverLocked) return 'locked';
  return archived ? 'read-only' : 'open';
}

export function canReportForumPost(
  post: ForumPost,
  userId: number | undefined
) {
  return (
    userId !== undefined &&
    post.author?.id !== undefined &&
    post.author.id !== userId
  );
}
