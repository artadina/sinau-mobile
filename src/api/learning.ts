import { api, apiDownloadFile } from './client';
import type { Directory, DownloadProgress } from 'expo-file-system';

type ApiResponse<T> = {
  data: T;
};

export type ModuleSummary = {
  id: number;
  title: string;
  description: string;
  creator_name?: string | null;
  cover: string | null;
  active_unit_count: number;
  estimated_duration: number;
  learner_count?: number | null;
  popularity_rank?: number | null;
  progress_percentage: number;
  progress: ModuleProgressPosition;
};

export type UnitProgressStatus = 'belum' | 'sedang' | 'selesai';
export type TestStatus = UnitProgressStatus | 'terkunci';

export type ModuleProgressPosition = {
  completed_steps: number;
  total_steps: number;
  position_label: string;
};

export type ModuleStep = {
  id?: number | string;
  title?: string;
  label?: string;
  type?: string;
  status?: UnitProgressStatus;
  locked?: boolean;
};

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
  creator_name?: string | null;
  status?: string;
  learning_objectives: string;
  learner_count?: number | null;
  progress_percentage: number;
  progress?: ModuleProgressPosition;
  steps?: ModuleStep[];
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

export type LearningUnit = {
  id: number;
  module: { id: number; title: string };
  title: string;
  learning_objective: string | null;
  duration: number | null;
  reading_content: string;
  reading_pdf?: {
    available?: boolean;
    reason?: string;
  } | null;
  video:
    | { type: 'youtube'; video_id: string }
    | { type: 'file'; url: string };
  last_video_pos: number | null;
  is_completed: boolean;
  quiz_completed?: boolean;
  has_quiz_attempt?: boolean;
  quiz_attempt_count?: number;
};

export type UnitCompletion = {
  unit_id: number;
  is_completed: true;
  module_progress_percentage: number;
  next_unit: { id: number; title: string } | null;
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

// FR-L10, FR-L11, FR-L12; AC-15, AC-16, AC-18: materi dan posisi dari server.
export async function getUnit(unitId: string) {
  const response = await api<ApiResponse<LearningUnit>>(
    `/api/units/${encodeURIComponent(unitId)}`
  );
  return response.data;
}

export type UnitReadingPdfAvailability = NonNullable<
  LearningUnit['reading_pdf']
>;

export function downloadUnitReadingPdf(
  unitId: number,
  destination: Directory,
  onProgress: (progress: DownloadProgress) => void
) {
  return apiDownloadFile(
    `/api/units/${encodeURIComponent(String(unitId))}/reading.pdf`,
    destination,
    onProgress
  );
}

// AC-15: simpan detik terakhir; server tetap menentukan status progres.
export async function updateUnitProgress(unitId: string, lastVideoPos: number) {
  return api<{
    message: string;
    data: {
      unit_id: number;
      last_video_pos: number;
      is_completed: boolean;
    };
  }>(`/api/units/${encodeURIComponent(unitId)}/progress`, {
    method: 'PUT',
    body: { last_video_pos: lastVideoPos },
  });
}

// FR-L13, AC-17: completion idempoten dan unit berikutnya ditentukan server.
export async function completeUnit(unitId: string) {
  return api<{ message: string; data: UnitCompletion }>(
    `/api/units/${encodeURIComponent(unitId)}/complete`,
    { method: 'POST' }
  );
}
