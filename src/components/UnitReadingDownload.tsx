import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Directory, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { SymbolView } from 'expo-symbols';
import { downloadUnitReadingPdf } from '../api/learning';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import {
  clearDownloadedReading,
  getDownloadedReading,
  saveDownloadedReading,
  type DownloadedReading,
} from '../storage/readingDownloads';
import {
  clampDownloadPercentage,
  readingDownloadErrorMessage,
} from '../utils/readingDownload';
import {
  generateLocalUnitReadingPdf,
  isSizeLimitPdfReason,
  shouldFallbackToLocalReadingPdf,
} from '../utils/readingPdfFallback';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';

export function UnitReadingDownload({
  unitId,
  unitTitle,
  moduleTitle,
  learningObjective,
  readingHtml,
  available,
  reason,
  archived = false,
  cardMode = false,
}: {
  unitId: number;
  unitTitle?: string;
  moduleTitle?: string;
  learningObjective?: string | null;
  readingHtml?: string | null;
  available?: boolean;
  reason?: string;
  archived?: boolean;
  cardMode?: boolean;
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

  const hasReadingHtml = Boolean(readingHtml?.trim());
  const sizeLimitFallbackOnly =
    available === false && hasReadingHtml && isSizeLimitPdfReason(reason);
  const canDownload = !archived && (available !== false || sizeLimitFallbackOnly);

  const downloadPdf = useCallback(async () => {
    if (!canDownload) return;
    setIsDownloading(true);
    setDownloadPercentage(0);
    setActionError(null);
    setActionMessage(null);
    try {
      const directory = await Directory.pickDirectoryAsync();
      let file: File;
      if (sizeLimitFallbackOnly && readingHtml) {
        file = await generateLocalUnitReadingPdf({
          unitId,
          unitTitle,
          moduleTitle,
          learningObjective,
          readingHtml,
          destination: directory,
          onProgress: setDownloadPercentage,
        });
      } else {
        try {
          file = await downloadUnitReadingPdf(
            unitId,
            directory,
            ({ bytesWritten, totalBytes }) => {
              setDownloadPercentage(
                clampDownloadPercentage(bytesWritten, totalBytes)
              );
            }
          );
        } catch (downloadError) {
          if (
            readingHtml &&
            shouldFallbackToLocalReadingPdf(downloadError, readingHtml)
          ) {
            setDownloadPercentage(10);
            file = await generateLocalUnitReadingPdf({
              unitId,
              unitTitle,
              moduleTitle,
              learningObjective,
              readingHtml,
              destination: directory,
              onProgress: setDownloadPercentage,
            });
          } else {
            throw downloadError;
          }
        }
      }
      if (!file.exists || file.size === 0) {
        throw new Error('PDF bacaan belum berhasil disimpan ke perangkat.');
      }
      const saved = { uri: file.uri, name: file.name };
      setSavedFile(saved);
      try {
        await saveDownloadedReading(unitId, saved);
        setActionMessage(
          'PDF berhasil disimpan. Kamu bisa membukanya kapan saja.'
        );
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
  }, [
    canDownload,
    learningObjective,
    moduleTitle,
    readingHtml,
    sizeLimitFallbackOnly,
    unitId,
    unitTitle,
  ]);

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
        throw new Error(
          'Fitur berbagi berkas tidak tersedia di perangkat ini.'
        );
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
  const downloadDisabled = !canDownload || busy || isChecking;
  const disabledReason = archived
    ? 'Modul ini sudah tidak aktif. Unduhan baru tidak tersedia.'
    : !canDownload && available === false
      ? reason ?? 'Unduhan PDF belum tersedia untuk unit ini.'
      : null;

  const content = (
    <View style={cardMode ? undefined : { marginTop: spacing.lg }}>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.xs,
        }}
      >
        {cardMode ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.primarySoft,
              borderRadius: spacing.inputRadius,
              height: 40,
              justifyContent: 'center',
              width: 40,
            }}
          >
            <SymbolView
              name={{
                ios: 'doc.text.fill',
                android: 'description',
                web: 'description',
              }}
              size={20}
              tintColor={colors.primary}
            />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <AppText
            variant={cardMode ? 'bodyStrong' : 'heading'}
            style={{ marginBottom: savedFile ? spacing.xxs : 0 }}
          >
            {unitTitle ?? 'Bacaan PDF'}
          </AppText>
          {isChecking ? (
            <AppText variant="caption" style={{ fontSize: 13, lineHeight: 18 }}>
              Memeriksa unduhan lokal...
            </AppText>
          ) : savedFile ? (
            <View
              style={{
                alignItems: 'center',
                alignSelf: 'flex-start',
                backgroundColor: colors.successSoft,
                borderColor: colors.successBorder,
                borderRadius: 999,
                borderWidth: spacing.hairline,
                flexDirection: 'row',
                gap: spacing.xxs,
                marginTop: spacing.xxs,
                paddingHorizontal: spacing.sm,
                paddingVertical: 2,
              }}
            >
              <SymbolView
                name={{
                  ios: 'checkmark.circle.fill',
                  android: 'check_circle',
                  web: 'check_circle',
                }}
                size={14}
                tintColor={colors.success}
              />
              <AppText
                variant="caption"
                style={{
                  color: colors.success,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                Sudah diunduh
              </AppText>
            </View>
          ) : null}
        </View>
      </View>

      {disabledReason ? (
        <AppText
          variant="caption"
          style={{
            color: colors.textMuted,
            fontSize: 14,
            lineHeight: 20,
            marginBottom: spacing.sm,
          }}
        >
          {disabledReason}
        </AppText>
      ) : null}

      {isDownloading ? (
        <View style={{ marginBottom: spacing.sm }}>
          <AppText variant="caption" style={{ marginBottom: spacing.xs }}>
            Progres unduhan: {downloadPercentage}%
          </AppText>
          <ProgressBar
            label={`Progres unduhan ${downloadPercentage}%`}
            progress={downloadPercentage}
          />
        </View>
      ) : null}

      <Button
        disabled={downloadDisabled}
        loading={isDownloading}
        onPress={() => void downloadPdf()}
        title={savedFile ? 'Unduh ulang bacaan (PDF)' : 'Unduh bacaan (PDF)'}
      />

      {savedFile ? (
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              disabled={busy}
              loading={isOpening}
              onPress={() => void openPdf()}
              title="Buka PDF"
              variant="secondary"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              disabled={busy}
              loading={isSharing}
              onPress={() => void sharePdf()}
              title="Bagikan PDF"
              variant="secondary"
            />
          </View>
        </View>
      ) : null}

      {actionMessage ? (
        <AppText
          accessibilityRole="alert"
          variant="caption"
          style={{ color: colors.success, marginTop: spacing.xs }}
        >
          {actionMessage}
        </AppText>
      ) : null}
      {actionError ? (
        <AppText
          accessibilityRole="alert"
          variant="caption"
          style={{ color: colors.danger, marginTop: spacing.xs }}
        >
          {actionError}
        </AppText>
      ) : null}
    </View>
  );

  if (cardMode) {
    return <Card style={{ padding: spacing.lg }}>{content}</Card>;
  }
  return content;
}
