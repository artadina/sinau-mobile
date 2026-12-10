import { api } from './client';
import { parseForumPage } from '../utils/forum';

export type ForumAuthor = {
  id?: number;
  name?: string;
  is_teacher?: boolean;
};

export type ForumUnit = {
  id?: number;
  title?: string;
} | null;

export type ForumPost = {
  id: number;
  module_id?: number;
  parent_id?: number | null;
  content?: string;
  content_preview?: string;
  author?: ForumAuthor;
  unit?: ForumUnit;
  reply_count?: number;
  created_at?: string;
};

export type ForumPage<T> = {
  data: T[];
  links?: {
    next?: string | null;
  };
  meta?: {
    current_page?: number;
    last_page?: number;
    per_page?: number;
  };
};

export type ForumTopic = ForumPost & {
  content: string;
  replies: ForumPage<ForumPost>;
};

export type ForumReport = {
  id: number;
  post_id: number;
  reason: string;
  status: 'pending';
  created_at: string;
};

type ApiResponse<T> = { data: T };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

// FR-L31–FR-L35: use only the Learner forum endpoints and pagination contract.
export async function getForumTopics(
  moduleId: number,
  page = 1,
  perPage = 15
) {
  const response = await api<unknown>(
    `/api/modules/${encodeURIComponent(String(moduleId))}/forum?page=${page}&per_page=${perPage}`
  );
  const result = parseForumPage<ForumPost>(response);
  if (!result) throw new Error('Daftar topik belum bisa dibaca.');
  return result;
}

export async function getForumTopic(
  postId: number,
  page = 1,
  perPage = 15
) {
  const response = await api<ApiResponse<unknown>>(
    `/api/forum/posts/${encodeURIComponent(String(postId))}?page=${page}&per_page=${perPage}`
  );
  const topic = response.data;
  if (!isRecord(topic) || typeof topic.content !== 'string') {
    throw new Error('Percakapan belum bisa dibaca.');
  }
  const replies = parseForumPage<ForumPost>(topic.replies);
  if (!replies) throw new Error('Balasan percakapan belum bisa dibaca.');
  return { ...topic, replies } as ForumTopic;
}

export async function createForumTopic(
  moduleId: number,
  input: { content: string; unit_id?: number }
) {
  return api<ApiResponse<ForumPost>>(
    `/api/modules/${encodeURIComponent(String(moduleId))}/forum/topics`,
    { method: 'POST', body: input }
  );
}

export async function createForumReply(postId: number, content: string) {
  return api<ApiResponse<ForumPost>>(
    `/api/forum/posts/${encodeURIComponent(String(postId))}/replies`,
    { method: 'POST', body: { content } }
  );
}

export async function reportForumPost(postId: number, reason: string) {
  return api<ApiResponse<ForumReport>>(
    `/api/forum/posts/${encodeURIComponent(String(postId))}/report`,
    { method: 'POST', body: { reason } }
  );
}

