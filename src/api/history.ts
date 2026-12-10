import { api } from './client';
import type { ModuleProgressPosition } from './learning';

export type Badge = {
  id: number;
  module: {
    id: number;
    title: string;
  };
  earned_at: string;
};

export type ProgressModule = {
  module: {
    id: number;
    title: string;
  };
  progress_percentage?: number;
  progress?: ModuleProgressPosition;
  units_completed: number;
  units_total: number;
  pre_test: {
    status: 'not_started' | 'in_progress' | 'completed';
  };
  post_test: {
    status: 'locked' | 'not_started' | 'in_progress' | 'completed';
    units_remaining: number;
  };
  pre_score: number | null;
  post_score: number | null;
  score_difference: number | null;
  attempt_count: number;
  badge: Badge | null;
};

export type HistoryAttempt = {
  id: number;
  type: 'pre' | 'post';
  score: number;
  completed_at: string;
  used_for_comparison: boolean;
};

export type ModuleHistory = {
  module: {
    id: number;
    title: string;
  };
  attempts: HistoryAttempt[];
  comparison: {
    pre_score: number | null;
    post_score: number | null;
    score_difference: number | null;
    pre_attempt_id: number | null;
    post_attempt_id: number | null;
  };
  units: {
    id: number;
    title: string;
    status: 'not_started' | 'in_progress' | 'completed';
  }[];
  badge: Badge | null;
};

type ApiResponse<T> = {
  data: T;
};

// FR-L24, FR-L26, FR-L27: nilai riwayat, progres, dan lencana berasal dari server.
export async function getProgress() {
  const response = await api<ApiResponse<ProgressModule[]>>('/api/progress');
  return response.data;
}

export async function getModuleHistory(moduleId: string) {
  const response = await api<ApiResponse<ModuleHistory>>(
    `/api/history/modules/${encodeURIComponent(moduleId)}`
  );
  return response.data;
}

export async function getBadges() {
  const response = await api<ApiResponse<Badge[]>>('/api/badges');
  return response.data;
}
