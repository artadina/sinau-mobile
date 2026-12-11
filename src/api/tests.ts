import { api } from './client';
import type { Badge } from './history';
import {
  getCachedTestResultItems,
  saveCachedTestResultItems,
} from '../storage/testResults';
import { parseCertificatePair, type CertificatePair } from '../utils/certificates';
import {
  mergeResultItemWithCache,
  normalizeResultItem,
  type NormalizedResultItem,
  type RawTestResultItem,
} from '../utils/testResults';

export type TestType = 'pre' | 'post';
export type TestInfoStatus =
  | 'belum_mulai'
  | 'sedang_berjalan'
  | 'selesai'
  | 'terkunci';

export type TestInfo = {
  type: TestType;
  title: string;
  question_count: number;
  estimated_minutes: number;
  status: TestInfoStatus;
  locked: boolean;
  pre_test_notice?: string;
  attempt_id?: number | null;
  remaining_active_units?: number;
  message?: string;
  hint?: string;
};

export type TestQuestion = {
  id: number;
  position: number;
  question_text: string;
  question_format: 'multiple_choice' | 'checkbox' | 'true_false';
  options: Record<string, string>;
};

export type TestAnswer = {
  question_id: number;
  selected_keys: string[];
};

export type TestAttempt = {
  attempt_id: number;
  type: TestType;
  status: 'sedang_berjalan';
  questions: TestQuestion[];
  answers: Record<string, string[]>;
};

export type TestResultItem = {
  question_id: number;
  position: number;
  question_text: string;
  options: Record<string, string>;
  learner_answers: string[];
  correct_keys: string[];
  is_correct: boolean | null;
  explanation: string;
};

export type TestResult = {
  attempt_id: number;
  type: TestType;
  status: 'selesai';
  score: number;
  appreciation: string;
  results: TestResultItem[];
  badge: Badge | null;
  certificates?: CertificatePair | null;
};

type ApiResponse<T> = {
  data: T;
};

const testPath = (moduleId: string, type: TestType) =>
  `/api/modules/${encodeURIComponent(moduleId)}/tests/${type}`;

// FR-L17, FR-L18, AC-19, AC-20, AC-27: metadata and lock reasons come from Bagian C.
export async function getTestInfo(moduleId: string, type: TestType) {
  const response = await api<ApiResponse<TestInfo>>(testPath(moduleId, type));
  return response.data;
}

// FR-L22, AC-21: start is idempotent and restores the server's answers.
export async function startTest(moduleId: string, type: TestType) {
  return api<{ message: string; data: TestAttempt }>(
    `${testPath(moduleId, type)}/start`,
    { method: 'POST' }
  );
}

// FR-L22, AC-21: the server accepts one or several saved answers.
export async function saveTestAnswers(
  attemptId: number,
  answers: TestAnswer[]
) {
  return api<{
    message: string;
    data: {
      attempt_id: number;
      saved_question_ids: number[];
      status: 'sedang_berjalan';
    };
  }>(`/api/test-attempts/${encodeURIComponent(String(attemptId))}/answers`, {
    method: 'PUT',
    body: { answers },
  });
}

function normalizeTestResultPayload(
  raw: TestResult,
  cachedItems: NormalizedResultItem[] = []
): TestResult {
  const cacheByQuestionId = new Map(
    cachedItems.map((entry) => [entry.question_id, entry])
  );
  const rawItems = Array.isArray(raw.results) ? raw.results : [];
  const normalizedResults: TestResultItem[] = rawItems.map((entry, index) => {
    const normalized = normalizeResultItem(
      entry as unknown as RawTestResultItem,
      raw.score
    );
    const merged = mergeResultItemWithCache(
      normalized,
      cacheByQuestionId.get(normalized.question_id)
    );
    return {
      question_id: merged.question_id,
      position: merged.position ?? index + 1,
      question_text: merged.question_text,
      options: merged.options,
      learner_answers: merged.learner_answers,
      correct_keys: merged.correct_keys,
      is_correct: merged.is_correct,
      explanation: merged.explanation,
    };
  });

  return {
    ...raw,
    results: normalizedResults,
    certificates: parseCertificatePair(raw.certificates),
  };
}

// FR-L20, FR-L21, AC-22, AC-28: score, answer keys, and badge come from the server.
export async function finishTest(attemptId: number) {
  const response = await api<{ message: string; data: TestResult }>(
    `/api/test-attempts/${encodeURIComponent(String(attemptId))}/finish`,
    { method: 'POST' }
  );
  const cachedItems = await getCachedTestResultItems(attemptId);
  const normalized = normalizeTestResultPayload(response.data, cachedItems);
  await saveCachedTestResultItems(attemptId, normalized.results);
  return {
    ...response,
    data: normalized,
  };
}

export async function getTestResult(attemptId: number) {
  const response = await api<ApiResponse<TestResult>>(
    `/api/test-attempts/${encodeURIComponent(String(attemptId))}/result`
  );
  const cachedItems = await getCachedTestResultItems(attemptId);
  const normalized = normalizeTestResultPayload(response.data, cachedItems);
  await saveCachedTestResultItems(attemptId, normalized.results);
  return normalized;
}
