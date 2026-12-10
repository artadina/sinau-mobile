import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'sinau_completed_unit_quizzes_';

function storageKey(userId: number) {
  return `${KEY_PREFIX}${userId}`;
}

async function readCompletedIds(userId: number): Promise<number[]> {
  const raw = await AsyncStorage.getItem(storageKey(userId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is number => typeof item === 'number')
      : [];
  } catch {
    return [];
  }
}

export async function hasCompletedUnitQuiz(
  userId: number,
  unitId: number
): Promise<boolean> {
  if (!Number.isFinite(unitId)) return false;
  const ids = await readCompletedIds(userId);
  return ids.includes(unitId);
}

export async function markUnitQuizCompleted(
  userId: number,
  unitId: number
): Promise<void> {
  if (!Number.isFinite(unitId)) return;
  const ids = await readCompletedIds(userId);
  if (ids.includes(unitId)) return;
  await AsyncStorage.setItem(
    storageKey(userId),
    JSON.stringify([...ids, unitId])
  );
}

export async function clearCompletedUnitQuizzes(userId: number): Promise<void> {
  await AsyncStorage.removeItem(storageKey(userId));
}

