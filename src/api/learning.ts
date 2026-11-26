import { api } from './client';

type ApiResponse<T> = {
  data: T;
};

export type ModuleSummary = {
  id: number;
  title: string;
  description: string;
  cover: string | null;
  active_unit_count: number;
  estimated_duration: number;
  progress_percentage: number;
};

export type UnitProgressStatus = 'belum' | 'sedang' | 'selesai';
export type TestStatus = UnitProgressStatus | 'terkunci';

export type HomeData = {
  continue_learning: {
    unit_id: number;
    unit_title: string;
    module_id: number;
    module_title: string;
    remaining_duration: number | null;
  } | null;
};

export type ModuleDetail = {
  id: number;
  title: string;
  description: string;
  learning_objectives: string;
  progress_percentage: number;
  pre_test: {
    status: UnitProgressStatus | 'completed';
  };
  post_test: {
    status: TestStatus;
  };
  units: {
    id: number;
    title: string;
    sequence_order: number;
    status: UnitProgressStatus;
  }[];
};

// FR-L08, FR-L09, FR-L14: gunakan hanya kontrak endpoint bagian B.
export async function getHomeData() {
  const response = await api<ApiResponse<HomeData>>('/api/home');
  return response.data;
}

export async function getModules() {
  const response = await api<ApiResponse<ModuleSummary[]>>('/api/modules');
  return response.data;
}

export async function getModuleDetail(moduleId: string) {
  const response = await api<ApiResponse<ModuleDetail>>(
    `/api/modules/${encodeURIComponent(moduleId)}`
  );
  return response.data;
}
