import type { ModuleSummary } from '../api/learning';
import { clampProgressPercentage } from './moduleProgress';

export type ModuleFilterKey = 'all' | 'in_progress' | 'completed';

export type ModuleFilterOption = {
  key: ModuleFilterKey;
  label: string;
  emptyTitle: string;
  emptyDescription: string;
};

export const MODULE_FILTERS: readonly ModuleFilterOption[] = [
  {
    key: 'all',
    label: 'Semua',
    emptyTitle: 'Belum ada modul',
    emptyDescription: 'Modul belajar akan tampil di sini.',
  },
  {
    key: 'in_progress',
    label: 'Sedang dipelajari',
    emptyTitle: 'Belum ada modul yang sedang dipelajari.',
    emptyDescription: 'Mulai pelajari salah satu modul untuk melihatnya di sini.',
  },
  {
    key: 'completed',
    label: 'Selesai',
    emptyTitle: 'Belum ada modul yang selesai.',
    emptyDescription: 'Selesaikan seluruh unit modul untuk melihatnya di sini.',
  },
] as const;

export type ModuleLearningState = 'not_started' | 'in_progress' | 'completed';

/**
 * Classifies a module strictly from server-provided progress fields without
 * recalculating progress percentages on the client.
 */
export function getModuleLearningState(
  module: Pick<ModuleSummary, 'progress_percentage' | 'progress'>
): ModuleLearningState {
  const progress = clampProgressPercentage(module.progress_percentage);
  if (progress >= 100) {
    return 'completed';
  }
  const completedSteps = module.progress?.completed_steps ?? 0;
  if (progress > 0 || completedSteps > 0) {
    return 'in_progress';
  }
  return 'not_started';
}

export function filterModules(
  modules: readonly ModuleSummary[],
  filter: ModuleFilterKey
): ModuleSummary[] {
  if (filter === 'all') {
    return [...modules];
  }
  return modules.filter(
    (module) => getModuleLearningState(module) === filter
  );
}

export function getModuleFilterEmptyState(filter: ModuleFilterKey) {
  return (
    MODULE_FILTERS.find((option) => option.key === filter) ?? MODULE_FILTERS[0]
  );
}
