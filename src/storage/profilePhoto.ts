import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const KEY_PREFIX = 'sinau_profile_photo_';

function storageKey(userId: number) {
  return `${KEY_PREFIX}${userId}`;
}

function safeExtension(uri: string) {
  const clean = uri.split('?')[0]?.split('#')[0] ?? '';
  const match = clean.match(/\.([a-zA-Z0-9]{2,5})$/);
  return match ? `.${match[1].toLowerCase()}` : '.jpg';
}

function deleteLocalPhotoFile(uri: string | null) {
  if (!uri || Platform.OS === 'web' || !uri.startsWith('file://')) return;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup failures for missing or inaccessible files.
  }
}

export async function getProfilePhoto(userId: number): Promise<string | null> {
  const value = await AsyncStorage.getItem(storageKey(userId));
  if (!value) return null;

  if (Platform.OS !== 'web' && value.startsWith('file://')) {
    try {
      const file = new File(value);
      if (!file.exists) {
        await AsyncStorage.removeItem(storageKey(userId));
        return null;
      }
    } catch {
      return null;
    }
  }

  return value;
}

export async function saveProfilePhoto(
  userId: number,
  sourceUri: string
): Promise<string> {
  const previousUri = await AsyncStorage.getItem(storageKey(userId));
  let storedUri = sourceUri;

  if (Platform.OS !== 'web' && sourceUri.startsWith('file://')) {
    try {
      const targetFile = new File(
        Paths.document,
        `profile-photo-${userId}-${Date.now()}${safeExtension(sourceUri)}`
      );
      const sourceFile = new File(sourceUri);
      await sourceFile.copy(targetFile);
      if (targetFile.exists) {
        storedUri = targetFile.uri;
      }
    } catch {
      storedUri = sourceUri;
    }
  }

  await AsyncStorage.setItem(storageKey(userId), storedUri);
  if (previousUri && previousUri !== storedUri) {
    deleteLocalPhotoFile(previousUri);
  }
  return storedUri;
}

export async function clearProfilePhoto(userId: number): Promise<void> {
  const previousUri = await AsyncStorage.getItem(storageKey(userId));
  await AsyncStorage.removeItem(storageKey(userId));
  deleteLocalPhotoFile(previousUri);
}

