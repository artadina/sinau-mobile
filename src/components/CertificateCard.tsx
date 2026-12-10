import { Pressable, View } from 'react-native';
import type { CertificateRecord } from '../utils/certificates';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';
import { Card } from './Card';

function issuedDate(value?: string) {
  if (!value) return 'Tanggal terbit belum tersedia';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function CertificateCard({
  certificate,
  fallbackTitle = 'Sertifikat',
  isMilestoneNew = false,
  onPress,
}: {
  certificate: CertificateRecord;
  fallbackTitle?: string;
  isMilestoneNew?: boolean;
  onPress?: () => void;
}) {
  const title =
    certificate.title?.trim() ||
    certificate.module_title?.trim() ||
    fallbackTitle;

  return (
    <Pressable
      accessibilityHint={onPress ? 'Buka detail sertifikat' : undefined}
      accessibilityLabel={`${title}, nomor ${certificate.certificate_number ?? 'belum tersedia'}`}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed && onPress ? 0.88 : 1 })}
    >
      <Card style={{ marginBottom: spacing.sm }}>
        <View>
          <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
            {title}
          </AppText>
          {isMilestoneNew ? (
            <AppText
              variant="bodyStrong"
              style={{ marginBottom: spacing.xs }}
            >
              Pencapaian baru
            </AppText>
          ) : null}
          <AppText variant="body" style={{ marginBottom: spacing.xxs }}>
            Terbit: {issuedDate(certificate.issued_at)}
          </AppText>
          <AppText variant="body">
            Nomor sertifikat:{' '}
            {certificate.certificate_number ?? 'Belum tersedia'}
          </AppText>
        </View>
      </Card>
    </Pressable>
  );
}
