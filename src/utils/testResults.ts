import { htmlToPlainText } from './htmlText';

export type RawTestResultItem = {
  question_id: number;
  position?: number;
  question_text: string;
  options?: Record<string, string> | null;
  learner_answers?: unknown;
  learner_answer?: unknown;
  selected_keys?: unknown;
  selected_key?: unknown;
  user_answers?: unknown;
  user_answer?: unknown;
  correct_keys?: unknown;
  correct_key?: unknown;
  correct_answers?: unknown;
  correct_answer?: unknown;
  answer_keys?: unknown;
  answer_key?: unknown;
  expected_keys?: unknown;
  expected_key?: unknown;
  is_correct?: boolean | number | string | null;
  correct?: boolean | number | string | null;
  is_right?: boolean | number | string | null;
  credit?: number | null;
  explanation?: string | null;
  pembahasan?: string | null;
  answer?: Record<string, unknown> | null;
  question?: Record<string, unknown> | null;
};

export type NormalizedResultItem = {
  question_id: number;
  position?: number;
  question_text: string;
  options: Record<string, string>;
  learner_answers: string[];
  correct_keys: string[];
  is_correct: boolean | null;
  explanation: string;
};

function readNested(
  container: Record<string, unknown> | null | undefined,
  key: string
): unknown {
  if (!container || typeof container !== 'object') return undefined;
  return container[key];
}

export function extractKeyArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((entry): entry is string | number =>
        typeof entry === 'string' || typeof entry === 'number'
      )
      .map((entry) => String(entry).trim())
      .filter((entry) => entry.length > 0);
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];

    if (trimmed.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return extractKeyArray(parsed);
        }
      } catch {
        // Lanjutkan ke parsing string biasa jika bukan JSON array.
      }
    }

    if (trimmed.includes(',')) {
      return trimmed
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
    }

    return [trimmed];
  }

  if (typeof value === 'number') {
    return [String(value)];
  }

  if (value && typeof value === 'object') {
    return extractKeyArray(Object.values(value));
  }

  return [];
}

function parseExplicitBoolean(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (value === 1) return true;
    if (value === 0) return false;
    return null;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
      return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === 'no') {
      return false;
    }
  }
  return null;
}

function keysMatchCaseInsensitive(a: string[], b: string[]): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const setA = new Set(a.map((item) => item.trim().toUpperCase()));
  const setB = new Set(b.map((item) => item.trim().toUpperCase()));
  if (setA.size !== setB.size) return false;
  for (const key of setA) {
    if (!setB.has(key)) return false;
  }
  return true;
}

function firstNonEmptyText(...candidates: unknown[]): string {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate;
    }
  }
  return '';
}

export function lookupOptionText(
  options: Record<string, string> | null | undefined,
  key: string
): string {
  if (!options) return key;
  if (key in options) return options[key];
  const upper = key.toUpperCase();
  if (upper in options) return options[upper];
  const lower = key.toLowerCase();
  if (lower in options) return options[lower];
  return key;
}

export function formatAnswerLabels(
  keys: unknown,
  options: Record<string, string> | null | undefined,
  emptyLabel = 'Belum dijawab'
): string {
  const safeKeys = extractKeyArray(keys);
  if (safeKeys.length === 0) return emptyLabel;
  return safeKeys
    .map((key) => {
      const optionText = htmlToPlainText(lookupOptionText(options, key));
      return optionText ? `${key}. ${optionText}` : key;
    })
    .join(', ');
}

export function normalizeResultItem(
  item: RawTestResultItem,
  totalScore?: number | null
): NormalizedResultItem {
  const learnerAnswers = extractKeyArray(
    item.learner_answers ??
      item.selected_keys ??
      item.learner_answer ??
      item.selected_key ??
      item.user_answers ??
      item.user_answer ??
      readNested(item.answer, 'selected_keys') ??
      readNested(item.answer, 'selected_key')
  );

  let correctKeys = extractKeyArray(
    item.correct_keys ??
      item.correct_key ??
      item.correct_answers ??
      item.correct_answer ??
      item.answer_keys ??
      item.answer_key ??
      item.expected_keys ??
      item.expected_key ??
      readNested(item.question, 'correct_keys') ??
      readNested(item.question, 'correct_key')
  );

  const explanation = firstNonEmptyText(
    item.explanation,
    item.pembahasan,
    readNested(item.question, 'explanation'),
    readNested(item.question, 'pembahasan')
  );

  let isCorrect = parseExplicitBoolean(
    item.is_correct ?? item.correct ?? item.is_right
  );

  if (isCorrect === null && typeof item.credit === 'number' && !Number.isNaN(item.credit)) {
    if (item.credit >= 1) {
      isCorrect = true;
    } else if (item.credit === 0) {
      isCorrect = false;
    }
  }

  if (correctKeys.length > 0) {
    const matched = keysMatchCaseInsensitive(learnerAnswers, correctKeys);
    if (isCorrect === null) {
      isCorrect = matched;
    }
  }

  const numericScore =
    typeof totalScore === 'number' && !Number.isNaN(totalScore)
      ? totalScore
      : null;

  if (numericScore === 100) {
    if (learnerAnswers.length > 0) {
      isCorrect = true;
      if (correctKeys.length === 0) {
        correctKeys = learnerAnswers;
      }
    }
  } else if (numericScore === 0) {
    isCorrect = false;
  }

  return {
    question_id: item.question_id,
    position: item.position,
    question_text: item.question_text,
    options: item.options ?? {},
    learner_answers: learnerAnswers,
    correct_keys: correctKeys,
    is_correct: isCorrect,
    explanation,
  };
}

export function mergeResultItemWithCache(
  primary: NormalizedResultItem,
  cached?: NormalizedResultItem | null
): NormalizedResultItem {
  if (!cached) return primary;

  const learnerAnswers =
    primary.learner_answers.length > 0
      ? primary.learner_answers
      : cached.learner_answers;
  const correctKeys =
    primary.correct_keys.length > 0 ? primary.correct_keys : cached.correct_keys;
  const explanation = primary.explanation || cached.explanation;

  let isCorrect = primary.is_correct;
  if (isCorrect === null && cached.is_correct !== null) {
    isCorrect = cached.is_correct;
  }
  if (isCorrect === null && correctKeys.length > 0) {
    isCorrect = keysMatchCaseInsensitive(learnerAnswers, correctKeys);
  }

  return {
    ...primary,
    learner_answers: learnerAnswers,
    correct_keys: correctKeys,
    is_correct: isCorrect,
    explanation,
  };
}

