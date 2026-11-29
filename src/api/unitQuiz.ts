import { api } from './client';

type ApiResponse<T> = {
  data: T;
};

export type UnitQuizQuestion = {
  id: number;
  position: number;
  question_text: string;
  question_format: 'multiple_choice' | 'checkbox' | 'true_false';
  options: Record<string, string>;
};

export type UnitQuiz = {
  unit_id: number;
  title: string;
  question_count: number;
  questions: UnitQuizQuestion[];
};

export type UnitQuizAnswer = {
  question_id: number;
  selected_keys: string[];
};

export type UnitQuizResultItem = {
  question_id: number;
  question_text: string;
  options: Record<string, string>;
  learner_answers: string[];
  correct_keys: string[];
  is_correct: boolean;
  explanation: string;
};

export type UnitQuizResult = {
  attempt_id: number;
  unit_id: number;
  score: number;
  results: UnitQuizResultItem[];
  satisfactory: boolean;
  return_to_material: boolean;
  hint: string;
};

// FR-L28, AC-24: soal kuis dimuat dari kontrak Bagian C tanpa kunci jawaban.
export async function getUnitQuiz(unitId: string) {
  const response = await api<ApiResponse<UnitQuiz>>(
    `/api/units/${encodeURIComponent(unitId)}/quiz`
  );
  return response.data;
}

// FR-L29, AC-25: semua jawaban dikirim satu kali dan hasil penilaian berasal dari server.
export function submitUnitQuiz(unitId: string, answers: UnitQuizAnswer[]) {
  return api<{ message: string; data: UnitQuizResult }>(
    `/api/units/${encodeURIComponent(unitId)}/quiz/submit`,
    {
      method: 'POST',
      body: { answers },
    }
  );
}
