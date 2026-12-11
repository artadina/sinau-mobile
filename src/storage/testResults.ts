import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NormalizedResultItem } from '../utils/testResults';

const KEY_PREFIX = 'sinau_test_result_items_';

function storageKey(attemptId: number) {
  return `${KEY_PREFIX}${attemptId}`;
}

export async function saveCachedTestResultItems(
  attemptId: number,
  items: NormalizedResultItem[]
): Promise<void> {
  if (!Number.isFinite(attemptId) || items.length === 0) return;
  try {
    await AsyncStorage.setItem(storageKey(attemptId), JSON.stringify(items));
  } catch {
    // Abaikan kegagalan cache lokal agar alur tes tetap berjalan.
  }
}

export async function getCachedTestResultItems(
  attemptId: number
): Promise<NormalizedResultItem[]> {
  if (!Number.isFinite(attemptId)) return [];
  try {
    const raw = await AsyncStorage.getItem(storageKey(attemptId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as NormalizedResultItem[]) : [];
  } catch {
    return [];
  }
}

