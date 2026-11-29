import AsyncStorage from '@react-native-async-storage/async-storage';
import type { TestAnswer } from '../api/tests';

let storageQueue: Promise<void> = Promise.resolve();

function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const result = storageQueue.then(operation, operation);
  storageQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function storageKey(attemptId: number) {
  return `@sinau/test-attempt-answers/${attemptId}`;
}

function parseAnswers(value: string | null): TestAnswer[] {
  if (!value) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) {
    throw new Error('Jawaban tes yang tersimpan belum dapat dibaca.');
  }
  return parsed.map((answer: unknown) => {
    if (
      typeof answer !== 'object' ||
      answer === null ||
      !('question_id' in answer) ||
      !('selected_keys' in answer) ||
      typeof answer.question_id !== 'number' ||
      !Array.isArray(answer.selected_keys) ||
      !answer.selected_keys.every((key: unknown) => typeof key === 'string')
    ) {
      throw new Error('Jawaban tes yang tersimpan belum dapat dibaca.');
    }
    return {
      question_id: answer.question_id,
      selected_keys: answer.selected_keys,
    };
  });
}

export function getPendingTestAnswers(attemptId: number) {
  return serialized(async () =>
    parseAnswers(await AsyncStorage.getItem(storageKey(attemptId)))
  );
}

export function savePendingTestAnswers(
  attemptId: number,
  answers: TestAnswer[]
) {
  return serialized(async () => {
    const stored = parseAnswers(
      await AsyncStorage.getItem(storageKey(attemptId))
    );
    const merged = new Map(
      stored.map((answer) => [answer.question_id, answer.selected_keys])
    );
    for (const answer of answers) {
      merged.set(answer.question_id, answer.selected_keys);
    }
    await AsyncStorage.setItem(
      storageKey(attemptId),
      JSON.stringify(
        Array.from(merged, ([question_id, selected_keys]) => ({
          question_id,
          selected_keys,
        }))
      )
    );
  });
}

export function removePendingTestAnswers(
  attemptId: number,
  answers: TestAnswer[]
) {
  return serialized(async () => {
    const stored = parseAnswers(
      await AsyncStorage.getItem(storageKey(attemptId))
    );
    const sent = new Map(
      answers.map((answer) => [answer.question_id, answer.selected_keys])
    );
    const remaining = stored.filter((answer) => {
      const savedKeys = sent.get(answer.question_id);
      return (
        savedKeys === undefined ||
        JSON.stringify(savedKeys) !== JSON.stringify(answer.selected_keys)
      );
    });
    if (remaining.length === 0) {
      await AsyncStorage.removeItem(storageKey(attemptId));
      return;
    }
    await AsyncStorage.setItem(storageKey(attemptId), JSON.stringify(remaining));
  });
}
