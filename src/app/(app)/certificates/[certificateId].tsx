import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { File } from 'expo-file-system';
import { getCertificate } from '../../../api/certificates';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { CertificateCard } from '../../../components/CertificateCard';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import {
  downloadCertificatePdfToPickedDirectory,
  shareCertificatePdfFile,
} from '../../../utils/certificateActions';
import { certificateDownloadErrorMessage } from '../../../utils/certificateDownload';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function CertificateDetailScreen() {
  const params = useLocalSearchParams<{ certificateId?: string }>();
  const certificateId = firstParam(params.certificateId);
  const load = useCallback(() => {
    if (!certificateId) throw new Error('Sertifikat tidak dapat ditemukan.');
    return getCertificate(certificateId);
  }, [certificateId]);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const [savedFileUri, setSavedFileUri] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const downloadPdf = useCallback(async () => {
    setIsDownloading(true);
    setActionError(null);
    setActionMessage(null);
    try {
      if (!certificateId) throw new Error('Sertifikat tidak dapat ditemukan.');
      const uri = await downloadCertificatePdfToPickedDirectory(certificateId);
      setSavedFileUri(uri);
      setActionMessage('PDF berhasil disimpan di folder yang dipilih.');
    } catch (error) {
      setActionError(certificateDownloadErrorMessage(error));
    } finally {
      setIsDownloading(false);
    }
  }, [certificateId]);

  const sharePdf = useCallback(async () => {
    setIsSharing(true);
    setActionError(null);
    setActionMessage(null);
    try {
      if (!certificateId) throw new Error('Sertifikat tidak dapat ditemukan.');
      await shareCertificatePdfFile(certificateId);
    } catch (error) {
      setActionError(certificateDownloadErrorMessage(error));
    } finally {
      setIsSharing(false);
    }
  }, [certificateId]);

  const openPdf = useCallback(async () => {
    setIsOpening(true);
    setActionError(null);
    setActionMessage(null);
    try {
      if (!savedFileUri) {
        throw new Error('Unduh PDF terlebih dahulu untuk membukanya.');
      }
      const file = new File(savedFileUri);
      if (!(await file.canPreview({ mimeType: 'application/pdf' }))) {
        throw new Error(
          'Belum ada aplikasi di perangkat ini untuk membuka berkas PDF.'
        );
      }
      await file.preview({ mimeType: 'application/pdf' });
    } catch (error) {
      setActionError(certificateDownloadErrorMessage(error));
    } finally {
      setIsOpening(false);
    }
  }, [savedFileUri]);

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState message="Memuat sertifikat..." />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState
          message={state.message}
          onRetry={retry}
        />
      </ScreenContainer>
    );
  }

  if (!state.data) {
    return (
      <ScreenContainer>
        <EmptyState
          title="Sertifikat tidak ditemukan"
          description="Sertifikat ini tidak tersedia di akunmu."
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        Detail sertifikat
      </AppText>
      <CertificateCard
        certificate={state.data}
        fallbackTitle="Sertifikat penyelesaian"
      />
      <View style={{ marginTop: spacing.sm }}>
        <Button
          title="Unduh PDF"
          loading={isDownloading}
          disabled={isSharing || isOpening}
          onPress={() => void downloadPdf()}
        />
        {savedFileUri ? (
          <Button
            title="Buka PDF"
            variant="secondary"
            loading={isOpening}
            disabled={isDownloading || isSharing}
            onPress={() => void openPdf()}
            style={{
              borderColor: colors.primary,
              borderWidth: 1.5,
            }}
          />
        ) : null}
        <Button
          title="Bagikan"
          variant="secondary"
          loading={isSharing}
          disabled={isDownloading || isOpening}
          onPress={() => void sharePdf()}
          style={{
            borderColor: colors.primary,
            borderWidth: 1.5,
          }}
        />
      </View>
      {actionMessage ? (
        <AppText
          accessibilityRole="alert"
          style={{ marginTop: spacing.sm }}
        >
          {actionMessage}
        </AppText>
      ) : null}
      {actionError ? (
        <AppText
          accessibilityRole="alert"
          style={{ marginTop: spacing.sm }}
        >
          {actionError}
        </AppText>
      ) : null}
    </ScreenContainer>
  );
}
