import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Directory, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { downloadUnitReadingPdf } from '../api/learning';
import { AppText } from './AppText';
import { Button } from './Button';
import { ProgressBar } from './ProgressBar';
import {
  clearDownloadedReading,
  getDownloadedReading,
  saveDownloadedReading,
  type DownloadedReading,
} from '../storage/readingDownloads';
import { spacing } from '../theme/spacing';
import {
  clampDownloadPercentage,
  readingDownloadErrorMessage,
} from '../utils/readingDownload';

export function UnitReadingDownload({
  unitId,
  available,
  reason,
}: {
  unitId: number;
  available?: boolean;
  reason?: string;
}) {
  const [savedFile, setSavedFile] = useState<DownloadedReading | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [downloadPercentage, setDownloadPercentage] = useState(0);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshSavedFile = useCallback(async () => {
    setIsChecking(true);
    try {
      const saved = await getDownloadedReading(unitId);
      if (!saved) {
        setSavedFile(null);
        return;
      }
      const file = new File(saved.uri);
      if (!file.exists) {
        await clearDownloadedReading(unitId);
        setSavedFile(null);
        setActionError(
          'Berkas yang pernah diunduh tidak ditemukan. Silakan unduh kembali.'
        );
        return;
      }
      setSavedFile(saved);
    } catch (error) {
      setActionError(readingDownloadErrorMessage(error));
    } finally {
      setIsChecking(false);
    }
  }, [unitId]);

  useEffect(() => {
    void Promise.resolve().then(refreshSavedFile);
  }, [refreshSavedFile]);

  const downloadPdf = useCallback(async () => {
    if (available !== true) return;
    setIsDownloading(true);
    setDownloadPercentage(0);
    setActionError(null);
    setActionMessage(null);
    try {
      const directory = await Directory.pickDirectoryAsync();
      const file = await downloadUnitReadingPdf(
        unitId,
        directory,
        ({ bytesWritten, totalBytes }) => {
          setDownloadPercentage(
            clampDownloadPercentage(bytesWritten, totalBytes)
          );
        }
      );
      if (!file.exists || file.size === 0) {
        throw new Error('PDF bacaan belum berhasil disimpan ke perangkat.');
      }
      const saved = { uri: file.uri, name: file.name };
      setSavedFile(saved);
      try {
        await saveDownloadedReading(unitId, saved);
        setActionMessage('PDF berhasil disimpan. Kamu bisa membukanya kapan saja.');
      } catch {
        setActionError(
          'PDF sudah tersimpan, tetapi status unduhannya belum bisa diingat. Simpan lagi jika ingin membuka file nanti.'
        );
      }
    } catch (error) {
      setActionError(readingDownloadErrorMessage(error));
    } finally {
      setIsDownloading(false);
    }
  }, [available, unitId]);

  const openPdf = useCallback(async () => {
    if (!savedFile) return;
    setIsOpening(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const file = new File(savedFile.uri);
      if (!file.exists) {
        await clearDownloadedReading(unitId);
        setSavedFile(null);
        throw new Error(
          'Berkas yang pernah diunduh tidak ditemukan. Silakan unduh kembali.'
        );
      }
      if (!(await file.canPreview({ mimeType: 'application/pdf' }))) {
        throw new Error(
          'Belum ada aplikasi di perangkat ini untuk membuka berkas PDF.'
        );
      }
      await file.preview({ mimeType: 'application/pdf' });
    } catch (error) {
      setActionError(readingDownloadErrorMessage(error));
    } finally {
      setIsOpening(false);
    }
  }, [savedFile, unitId]);

  const sharePdf = useCallback(async () => {
    if (!savedFile) return;
    setIsSharing(true);
    setActionError(null);
    setActionMessage(null);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Fitur berbagi berkas tidak tersedia di perangkat ini.');
      }
      await Sharing.shareAsync(savedFile.uri, {
        dialogTitle: 'Bagikan bacaan PDF',
        mimeType: 'application/pdf',
      });
    } catch (error) {
      setActionError(readingDownloadErrorMessage(error));
    } finally {
      setIsSharing(false);
    }
  }, [savedFile]);

  const busy = isDownloading || isOpening || isSharing;
  const downloadDisabled = available !== true || busy || isChecking;

  return (
    <View style={{ marginTop: spacing.lg }}>
      <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
        Bacaan PDF
      </AppText>
      {isChecking ? (
        <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
          Memeriksa unduhan lokal...
        </AppText>
      ) : savedFile ? (
        <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
          Sudah diunduh
        </AppText>
      ) : null}
      {available !== true ? (
        <AppText
          variant="body"
          style={{ marginBottom: spacing.xs }}
        >
          {reason ?? 'Unduhan PDF belum tersedia untuk unit ini.'}
        </AppText>
      ) : null}
      {isDownloading ? (
        <View style={{ marginBottom: spacing.sm }}>
          <AppText variant="body" style={{ marginBottom: spacing.xs }}>
            Progres unduhan: {downloadPercentage}%
          </AppText>
          <ProgressBar
            progress={downloadPercentage}
            label={`Progres unduhan ${downloadPercentage}%`}
          />
        </View>
      ) : null}
      <Button
        title={savedFile ? 'Unduh ulang bacaan (PDF)' : 'Unduh bacaan (PDF)'}
        loading={isDownloading}
        disabled={downloadDisabled}
        onPress={() => void downloadPdf()}
      />
      {savedFile ? (
        <>
          <Button
            title="Buka PDF"
            variant="secondary"
            loading={isOpening}
            disabled={busy}
            onPress={() => void openPdf()}
          />
          <Button
            title="Bagikan PDF"
            variant="secondary"
            loading={isSharing}
            disabled={busy}
            onPress={() => void sharePdf()}
          />
        </>
      ) : null}
      {actionMessage ? (
        <AppText
          accessibilityRole="alert"
          style={{ marginTop: spacing.xs }}
        >
          {actionMessage}
        </AppText>
      ) : null}
      {actionError ? (
        <AppText
          accessibilityRole="alert"
          style={{ marginTop: spacing.xs }}
        >
          {actionError}
        </AppText>
      ) : null}
    </View>
  );
}
