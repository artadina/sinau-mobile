import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseDownloadedReading } from '../utils/readingDownload';

const KEY_PREFIX = 'sinau_reading_pdf_';

export type DownloadedReading = {
  uri: string;
  name: string;
};

export async function getDownloadedReading(unitId: number) {
  const value = await AsyncStorage.getItem(`${KEY_PREFIX}${unitId}`);
  const parsed = parseDownloadedReading(value);
  if (value && !parsed) {
    await AsyncStorage.removeItem(`${KEY_PREFIX}${unitId}`);
  }
  return parsed;
}

export async function saveDownloadedReading(
  unitId: number,
  file: DownloadedReading
) {
  await AsyncStorage.setItem(
    `${KEY_PREFIX}${unitId}`,
    JSON.stringify(file)
  );
}

export async function clearDownloadedReading(unitId: number) {
  await AsyncStorage.removeItem(`${KEY_PREFIX}${unitId}`);
}
