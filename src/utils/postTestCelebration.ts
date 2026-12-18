import type { Badge } from '../api/history';
import { findModuleBadge } from './moduleDetailTimeline';

export const POST_TEST_PASSING_SCORE = 50;
export const POST_TEST_EXCELLENT_SCORE = 80;

export type PostTestCelebrationTier = 'excellent' | 'pass' | 'none';

export function getPostTestCelebrationTier(
  score: number
): PostTestCelebrationTier {
  if (!Number.isFinite(score)) return 'none';
  if (score >= POST_TEST_EXCELLENT_SCORE) return 'excellent';
  if (score >= POST_TEST_PASSING_SCORE) return 'pass';
  return 'none';
}

export function resolvePostTestBadge(params: {
  type: 'pre' | 'post';
  score: number;
  serverResultBadge?: Badge | null;
  serverBadges?: readonly Badge[];
  moduleId: number;
  moduleTitle?: string | null;
}): Badge | null {
  if (params.type !== 'post') {
    return null;
  }

  if (params.serverResultBadge) {
    return params.serverResultBadge;
  }

  if (getPostTestCelebrationTier(params.score) === 'none') {
    return null;
  }

  if (params.serverBadges && params.serverBadges.length > 0) {
    const existing = findModuleBadge(params.serverBadges, params.moduleId);
    if (existing) {
      return existing;
    }
  }

  return {
    id: 0,
    module: {
      id: params.moduleId,
      title: params.moduleTitle?.trim() || 'Penyelesaian Modul',
    },
    earned_at: new Date().toISOString(),
  };
}

