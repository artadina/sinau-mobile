import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { getCertificates } from '../../../api/certificates';
import { getBadges } from '../../../api/history';
import type { Badge } from '../../../api/history';
import { AppText } from '../../../components/AppText';
import { CertificateCard } from '../../../components/CertificateCard';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { BadgeGridCard } from '../../../components/HistoryComponents';
import { LoadingState } from '../../../components/LoadingState';
import { MaroonSheetHeader } from '../../../components/MaroonSheetHeader';
import { ProgressBar } from '../../../components/ProgressBar';
import { useApiData } from '../../../hooks/useApiData';
import {
  getUnseenNewCertificateKeys,
  markCertificatesSeen,
} from '../../../storage/seenCertificates';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { spacing } from '../../../theme/spacing';
import {
  chunkItems,
  getCertificateKey,
  parseMilestoneProgress,
  sortCertificatesNewestFirst,
  type MilestoneProgressView,
} from '../../../utils/achievements';
import {
  downloadCertificatePdfToPickedDirectory,
  shareCertificatePdfFile,
} from '../../../utils/certificateActions';
import { certificateDownloadErrorMessage } from '../../../utils/certificateDownload';
import type { CertificateRecord } from '../../../utils/certificates';

type AchievementData = {
  badges: Badge[];
  certificates: CertificateRecord[];
  unseenKeys: string[];
};

type AchievementTab = 'certificates' | 'badges';

function MilestoneNextStepCard({
  milestone,
}: {
  milestone: MilestoneProgressView;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: spacing.cardRadius,
        borderWidth: spacing.hairline,
        marginBottom: spacing.md,
        padding: spacing.lg,
        ...shadows.card,
      }}
    >
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.md,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.roseBadge,
            borderRadius: spacing.inputRadius,
            height: 44,
            justifyContent: 'center',
            width: 44,
          }}
        >
          <SymbolView
            name={{
              ios: 'rosette',
              android: 'workspace_premium',
              web: 'workspace_premium',
            }}
            size={22}
            tintColor={colors.surface}
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppText
            variant="caption"
            style={{
              color: colors.rose,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 11,
              letterSpacing: 0.6,
              lineHeight: 15,
              textTransform: 'uppercase',
            }}
          >
            Langkah berikutnya
          </AppText>
          <AppText variant="bodyStrong">Menuju sertifikat berikutnya</AppText>
        </View>
      </View>

      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: spacing.xs,
        }}
      >
        <AppText
          variant="caption"
          style={{
            color: colors.text,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 13,
            lineHeight: 18,
          }}
        >
          {milestone.completed} dari {milestone.target} modul
        </AppText>
        <AppText
          variant="caption"
          style={{
            color: colors.text,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 13,
            lineHeight: 18,
          }}
        >
          {milestone.percentage}%
        </AppText>
      </View>
      <ProgressBar
        label={`Progres menuju sertifikat berikutnya ${milestone.percentage}%`}
        progress={milestone.percentage}
      />
      <AppText
        variant="caption"
        style={{ fontSize: 13, lineHeight: 18, marginTop: spacing.sm }}
      >
        Selesaikan {milestone.remaining} modul lagi untuk meraih Sertifikat
        Penyelesaian {milestone.target} Modul.
      </AppText>
    </View>
  );
}

export default function AchievementsScreen() {
  const params = useLocalSearchParams<{ tab?: string | string[] }>();
  const requestedTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const activeTab: AchievementTab =
    requestedTab === 'badges' ? 'badges' : 'certificates';

  const [dismissedNewChips, setDismissedNewChips] = useState(false);
  const [busyAction, setBusyAction] = useState<{
    key: string;
    type: 'download' | 'share';
  } | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<AchievementData> => {
    const [badges, certificates, unseenKeys] = await Promise.all([
      getBadges(),
      getCertificates(),
      getUnseenNewCertificateKeys(),
    ]);
    return { badges, certificates, unseenKeys };
  }, []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  const sortedCertificates = useMemo(
    () =>
      state.status === 'ready'
        ? sortCertificatesNewestFirst(state.data.certificates)
        : [],
    [state]
  );

  const unseenSet = useMemo(
    () =>
      dismissedNewChips
        ? new Set<string>()
        : new Set(state.status === 'ready' ? state.data.unseenKeys : []),
    [dismissedNewChips, state]
  );

  // Nilai milestone (X dan N) hanya dipakai bila tersedia dari server/konfigurasi.
  const milestoneProgress = useMemo(() => parseMilestoneProgress(), []);

  const badgeRows = useMemo(
    () =>
      state.status === 'ready' ? chunkItems(state.data.badges, 2) : [],
    [state]
  );

  const markVisibleCertificatesSeen = useCallback(() => {
    if (sortedCertificates.length === 0) return;
    void markCertificatesSeen(sortedCertificates).catch(() => undefined);
  }, [sortedCertificates]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (activeTab === 'certificates') {
          markVisibleCertificatesSeen();
        }
      };
    }, [activeTab, markVisibleCertificatesSeen])
  );

  const switchTab = (tab: AchievementTab) => {
    if (activeTab === 'certificates' && tab !== 'certificates') {
      setDismissedNewChips(true);
      markVisibleCertificatesSeen();
    }
    setActionError(null);
    setActionMessage(null);
    router.setParams({ tab });
  };

  const handleDownload = async (certificate: CertificateRecord, key: string) => {
    if (certificate.id === undefined) return;
    setBusyAction({ key, type: 'download' });
    setActionError(null);
    setActionMessage(null);
    try {
      await downloadCertificatePdfToPickedDirectory(String(certificate.id));
      setActionMessage('PDF sertifikat berhasil disimpan.');
    } catch (error) {
      setActionError(certificateDownloadErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async (certificate: CertificateRecord, key: string) => {
    if (certificate.id === undefined) return;
    setBusyAction({ key, type: 'share' });
    setActionError(null);
    setActionMessage(null);
    try {
      await shareCertificatePdfFile(String(certificate.id));
    } catch (error) {
      setActionError(certificateDownloadErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  if (state.status === 'loading') {
    return (
      <MaroonSheetHeader
        eyebrow="Hasil belajarmu"
        showTrophyIllustration
        title="Pencapaian"
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingBottom: spacing.tabBarClearance,
          }}
        >
          <LoadingState message="Memuat pencapaian..." />
        </View>
      </MaroonSheetHeader>
    );
  }

  if (state.status === 'error') {
    return (
      <MaroonSheetHeader
        eyebrow="Hasil belajarmu"
        showTrophyIllustration
        title="Pencapaian"
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: spacing.xl,
            paddingBottom: spacing.tabBarClearance,
          }}
        >
          <ErrorState
            message="Pencapaian belum bisa dimuat. Silakan coba lagi."
            onRetry={retry}
          />
        </View>
      </MaroonSheetHeader>
    );
  }

  return (
    <MaroonSheetHeader
      eyebrow="Hasil belajarmu"
      showTrophyIllustration
      title="Pencapaian"
    >
      <View
        style={{
          paddingBottom: spacing.sm,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
        }}
      >
        <View
          accessibilityRole="tablist"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: 999,
            borderWidth: spacing.hairline,
            flexDirection: 'row',
            padding: spacing.xxs,
            ...shadows.card,
          }}
        >
          {([
            ['certificates', 'Sertifikat'],
            ['badges', 'Lencana'],
          ] as const).map(([tab, title]) => {
            const selected = activeTab === tab;
            return (
              <Pressable
                key={tab}
                accessibilityLabel={title}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => switchTab(tab)}
                style={({ pressed }) => ({
                  alignItems: 'center',
                  backgroundColor: selected ? colors.primary : 'transparent',
                  borderRadius: 999,
                  flex: 1,
                  justifyContent: 'center',
                  minHeight: spacing.tapMin,
                  opacity: pressed ? 0.88 : 1,
                  paddingHorizontal: spacing.sm,
                })}
              >
                <AppText
                  variant="bodyStrong"
                  style={{
                    color: selected ? colors.surface : colors.text,
                    fontSize: 15,
                    lineHeight: 20,
                  }}
                >
                  {title}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: spacing.tabBarClearance,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.xs,
        }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'certificates' ? (
          <>
            {milestoneProgress ? (
              <MilestoneNextStepCard milestone={milestoneProgress} />
            ) : null}

            {actionMessage ? (
              <AppText
                accessibilityRole="alert"
                variant="caption"
                style={{
                  color: colors.success,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  marginBottom: spacing.sm,
                }}
              >
                {actionMessage}
              </AppText>
            ) : null}

            {actionError ? (
              <AppText
                accessibilityRole="alert"
                variant="caption"
                style={{
                  color: colors.danger,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  marginBottom: spacing.sm,
                }}
              >
                {actionError}
              </AppText>
            ) : null}

            {sortedCertificates.length === 0 ? (
              <View style={{ flex: 1, justifyContent: 'center' }}>
                <EmptyState
                  title="Belum ada sertifikat."
                  description="Selesaikan satu modul untuk mendapatkannya."
                />
              </View>
            ) : (
              sortedCertificates.map((certificate, index) => {
                const key =
                  getCertificateKey(certificate) ?? `cert-${index}`;
                const hasId = certificate.id !== undefined;
                return (
                  <CertificateCard
                    key={key}
                    actionDisabled={busyAction !== null}
                    certificate={certificate}
                    downloading={
                      busyAction?.key === key &&
                      busyAction.type === 'download'
                    }
                    isNew={unseenSet.has(key)}
                    onDownload={
                      hasId
                        ? () => void handleDownload(certificate, key)
                        : undefined
                    }
                    onPress={
                      hasId
                        ? () =>
                            router.push({
                              pathname: '/certificates/[certificateId]',
                              params: {
                                certificateId: String(certificate.id),
                              },
                            })
                        : undefined
                    }
                    onShare={
                      hasId
                        ? () => void handleShare(certificate, key)
                        : undefined
                    }
                    sharing={
                      busyAction?.key === key && busyAction.type === 'share'
                    }
                  />
                );
              })
            )}
          </>
        ) : state.data.badges.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState
              title="Belum ada lencana"
              description="Selesaikan semua unit dan post-test untuk mendapatkannya."
            />
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {badgeRows.map((row, rowIndex) => (
              <View
                key={`badge-row-${rowIndex}`}
                style={{ flexDirection: 'row', gap: spacing.sm }}
              >
                {row.map((badge) => (
                  <BadgeGridCard
                    key={badge.id}
                    earned
                    earnedAt={badge.earned_at}
                    title={badge.module.title}
                  />
                ))}
                {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </MaroonSheetHeader>
  );
}
