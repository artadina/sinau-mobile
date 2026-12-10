import { ActivityIndicator, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import {
  formatCertificateShortDate,
  isMilestoneCertificate,
} from '../utils/achievements';
import type { CertificateRecord } from '../utils/certificates';
import { AppText } from './AppText';

type CertificateCardProps = {
  certificate: CertificateRecord;
  fallbackTitle?: string;
  isMilestoneNew?: boolean;
  isNew?: boolean;
  onPress?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
  downloading?: boolean;
  sharing?: boolean;
  actionDisabled?: boolean;
};

function CardActionButton({
  title,
  symbol,
  loading,
  disabled,
  backgroundColor,
  borderColor,
  textColor,
  onPress,
}: {
  title: string;
  symbol: { ios: string; android: string; web: string };
  loading?: boolean;
  disabled?: boolean;
  backgroundColor: string;
  borderColor?: string;
  textColor: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityState={{ busy: Boolean(loading), disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor,
        borderColor: borderColor ?? backgroundColor,
        borderRadius: 999,
        borderWidth: spacing.hairline,
        flexDirection: 'row',
        gap: spacing.xs,
        justifyContent: 'center',
        minHeight: spacing.tapMin,
        opacity: disabled ? 0.65 : pressed ? 0.85 : 1,
        paddingHorizontal: spacing.md,
      })}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <SymbolView
          name={symbol as never}
          size={16}
          tintColor={textColor}
        />
      )}
      <AppText
        variant="caption"
        style={{
          color: textColor,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 13,
          lineHeight: 18,
        }}
      >
        {title}
      </AppText>
    </Pressable>
  );
}

export function CertificateCard({
  certificate,
  fallbackTitle = 'Sertifikat',
  isMilestoneNew = false,
  isNew = false,
  onPress,
  onDownload,
  onShare,
  downloading = false,
  sharing = false,
  actionDisabled = false,
}: CertificateCardProps) {
  const title =
    certificate.title?.trim() ||
    certificate.module_title?.trim() ||
    fallbackTitle;
  const milestone = isMilestoneCertificate(certificate);
  const showNewChip = isNew || isMilestoneNew;
  const issuedLabel = formatCertificateShortDate(certificate.issued_at);
  const numberLabel = certificate.certificate_number ?? 'Belum tersedia';

  const cardBackground = milestone ? colors.headerDark : colors.surface;
  const cardBorder = milestone ? colors.headerDark : colors.border;
  const iconBackground = milestone ? colors.goldBadgeBg : colors.primarySoft;
  const iconTint = milestone ? colors.headerDark : colors.primary;
  const titleColor = milestone ? colors.surface : colors.text;
  const mutedColor = milestone ? colors.primaryMutedText : colors.textMuted;

  const headerContent = (
    <View style={{ flexDirection: 'row', gap: spacing.md }}>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: iconBackground,
          borderRadius: spacing.inputRadius,
          height: 48,
          justifyContent: 'center',
          width: 48,
        }}
      >
        <SymbolView
          name={
            milestone
              ? {
                  ios: 'rosette',
                  android: 'workspace_premium',
                  web: 'workspace_premium',
                }
              : {
                  ios: 'doc.text.fill',
                  android: 'verified',
                  web: 'verified',
                }
          }
          size={24}
          tintColor={iconTint}
        />
      </View>
      <View style={{ flex: 1 }}>
        {showNewChip ? (
          <View
            style={{
              alignItems: 'center',
              alignSelf: 'flex-start',
              backgroundColor: colors.goldBadgeBg,
              borderRadius: 999,
              flexDirection: 'row',
              gap: spacing.xxs,
              marginBottom: spacing.xs,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
            }}
          >
            <SymbolView
              name={{
                ios: 'rosette',
                android: 'workspace_premium',
                web: 'workspace_premium',
              }}
              size={14}
              tintColor={colors.headerDark}
            />
            <AppText
              variant="caption"
              style={{
                color: colors.headerDark,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 12,
                lineHeight: 16,
              }}
            >
              Pencapaian baru
            </AppText>
          </View>
        ) : null}
        <AppText
          variant="heading"
          style={{
            color: titleColor,
            fontSize: 18,
            lineHeight: 24,
            marginBottom: spacing.xxs,
          }}
        >
          {title}
        </AppText>
        <AppText
          variant="caption"
          style={{ color: mutedColor, fontSize: 13, lineHeight: 18 }}
        >
          Terbit {issuedLabel}
        </AppText>
        <AppText
          variant="caption"
          style={{ color: mutedColor, fontSize: 13, lineHeight: 18 }}
        >
          {numberLabel}
        </AppText>
      </View>
    </View>
  );

  return (
    <View
      style={{
        backgroundColor: cardBackground,
        borderColor: cardBorder,
        borderRadius: spacing.cardRadius,
        borderWidth: spacing.hairline,
        marginBottom: spacing.md,
        padding: spacing.lg,
        ...shadows.card,
      }}
    >
      {onPress ? (
        <Pressable
          accessibilityHint="Buka detail sertifikat"
          accessibilityLabel={`${title}, nomor ${numberLabel}`}
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
        >
          {headerContent}
        </Pressable>
      ) : (
        headerContent
      )}

      {onDownload || onShare ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.sm,
            marginLeft: 48 + spacing.md,
            marginTop: spacing.md,
          }}
        >
          {onDownload ? (
            <CardActionButton
              backgroundColor={
                milestone ? colors.goldBadgeBg : colors.surface
              }
              borderColor={milestone ? colors.goldBadgeBg : colors.border}
              disabled={actionDisabled || downloading || sharing}
              loading={downloading}
              onPress={onDownload}
              symbol={{
                ios: 'arrow.down.to.line',
                android: 'download',
                web: 'download',
              }}
              textColor={milestone ? colors.headerDark : colors.text}
              title="Unduh"
            />
          ) : null}
          {onShare ? (
            <CardActionButton
              backgroundColor={
                milestone ? colors.glassFillLight : colors.surface
              }
              borderColor={
                milestone ? colors.glassBorderLight : colors.border
              }
              disabled={actionDisabled || downloading || sharing}
              loading={sharing}
              onPress={onShare}
              symbol={{
                ios: 'square.and.arrow.up',
                android: 'share',
                web: 'share',
              }}
              textColor={milestone ? colors.surface : colors.text}
              title="Bagikan"
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
