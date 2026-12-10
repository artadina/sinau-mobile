import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CertificateRecord } from '../utils/certificates';
import { getCertificateKey } from '../utils/achievements';

const NEW_CERTIFICATES_KEY = 'sinau_new_certificates';
const SEEN_CERTIFICATES_KEY = 'sinau_seen_certificates';

async function readKeyList(storageKey: string): Promise<string[]> {
  const raw = await AsyncStorage.getItem(storageKey);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

async function writeKeyList(storageKey: string, keys: string[]): Promise<void> {
  await AsyncStorage.setItem(storageKey, JSON.stringify(keys));
}

export async function recordNewlyIssuedCertificates(
  certificates: readonly (CertificateRecord | null | undefined)[]
): Promise<void> {
  const keys = certificates
    .map((cert) => (cert ? getCertificateKey(cert) : null))
    .filter((key): key is string => key !== null);
  if (keys.length === 0) return;

  const [existingNew, seen] = await Promise.all([
    readKeyList(NEW_CERTIFICATES_KEY),
    readKeyList(SEEN_CERTIFICATES_KEY),
  ]);
  const seenSet = new Set(seen);
  const nextNew = Array.from(
    new Set([...existingNew, ...keys.filter((key) => !seenSet.has(key))])
  );
  await writeKeyList(NEW_CERTIFICATES_KEY, nextNew);
}

export async function getUnseenNewCertificateKeys(): Promise<string[]> {
  const [newKeys, seenKeys] = await Promise.all([
    readKeyList(NEW_CERTIFICATES_KEY),
    readKeyList(SEEN_CERTIFICATES_KEY),
  ]);
  const seenSet = new Set(seenKeys);
  return newKeys.filter((key) => !seenSet.has(key));
}

export async function markCertificatesSeen(
  certificates: readonly CertificateRecord[]
): Promise<void> {
  const keys = certificates
    .map((cert) => getCertificateKey(cert))
    .filter((key): key is string => key !== null);
  if (keys.length === 0) return;

  const [existingNew, existingSeen] = await Promise.all([
    readKeyList(NEW_CERTIFICATES_KEY),
    readKeyList(SEEN_CERTIFICATES_KEY),
  ]);
  const newlySeenSet = new Set(keys);
  const nextSeen = Array.from(new Set([...existingSeen, ...keys]));
  const nextNew = existingNew.filter((key) => !newlySeenSet.has(key));
  await Promise.all([
    writeKeyList(SEEN_CERTIFICATES_KEY, nextSeen),
    writeKeyList(NEW_CERTIFICATES_KEY, nextNew),
  ]);
}
