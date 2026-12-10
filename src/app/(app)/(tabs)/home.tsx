import { useCallback, useState, type ComponentProps } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { getCertificates } from '../../../api/certificates';
import {
  getHomeData,
  getModules,
  type HomeData,
  type ModuleSummary,
} from '../../../api/learning';
import {
  getModuleHistory,
  getProgress,
  type ModuleHistory,
  type ProgressModule,
} from '../../../api/history';
import { useAuth } from '../../../auth/AuthProvider';
import { ContinueCard } from '../../../components/ContinueCard';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ModuleCard } from '../../../components/ModuleCard';
import { ProgressBar } from '../../../components/ProgressBar';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { spacing } from '../../../theme/spacing';
import type { CertificateRecord } from '../../../utils/certificates';
import { clampProgressPercentage } from '../../../utils/moduleProgress';

type HomeScreenData = {
  home: HomeData;
  modules: ModuleSummary[];
  certificates: CertificateRecord[];
  progress: ProgressModule[];
  completedModuleCount: number;
  overallProgress: number;
  scoreProgress: ModuleHistory | null;
};

type SymbolName = ComponentProps<typeof SymbolView>['name'];

function getInitial(name?: string | null) {
  const trimmed = name?.trim();
  if (!trimmed) return 'S';
  return trimmed.charAt(0).toUpperCase();
}

function computeOverallProgress(
  progress: ProgressModule[],
  modules: ModuleSummary[]
) {
  const totals = progress.reduce(
    (acc, item) => ({
      completed: acc.completed + item.units_completed,
      total: acc.total + item.units_total,
    }),
    { completed: 0, total: 0 }
  );
  if (totals.total > 0) {
    return clampProgressPercentage(
      Math.round((totals.completed / totals.total) * 100)
    );
  }
  if (modules.length > 0) {
    const sum = modules.reduce(
      (acc, item) => acc + clampProgressPercentage(item.progress_percentage),
      0
    );
    return clampProgressPercentage(Math.round(sum / modules.length));
  }
  return 0;
}

function getLatestScoreProgress(
  completedHistories: {
    history: ModuleHistory;
    completedAt: string | null;
  }[]
) {
  let latest: { history: ModuleHistory; completedAt: number; attemptId: number } | null =
    null;

  for (const { history, completedAt: completionDate } of completedHistories) {
    if (completionDate === null) return null;

    const attemptId = history.comparison.post_attempt_id;
    if (attemptId === null) continue;

    const postAttempt = history.attempts.find((attempt) => attempt.id === attemptId);
    if (!postAttempt) {
      throw new Error('Data perkembangan nilai belum sesuai. Silakan coba lagi.');
    }

    const completedAt = Date.parse(completionDate);
    if (!Number.isFinite(completedAt)) {
      throw new Error('Tanggal perkembangan nilai belum sesuai. Silakan coba lagi.');
    }

    if (
      latest === null ||
      completedAt > latest.completedAt ||
      (completedAt === latest.completedAt && attemptId > latest.attemptId)
    ) {
      latest = { history, completedAt, attemptId };
    }
  }

  return latest?.history ?? null;
}

function formatScore(value: number) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value);
}

function scoreDifferenceLabel(value: number) {
  if (value > 0) return `Naik ${formatScore(value)} poin`;
  if (value < 0) return `Turun ${formatScore(Math.abs(value))} poin`;
  return 'Nilai tetap';
}

function HomeGreetingHeader({
  name,
  photoUri,
  overallProgress,
}: {
  name?: string | null;
  photoUri?: string | null;
  overallProgress: number | null;
}) {
  const displayName = name?.trim() || 'Pelajar';
  const [failedPhotoUri, setFailedPhotoUri] = useState<string | null>(null);
  const showPhoto = Boolean(photoUri) && failedPhotoUri !== photoUri;

  return (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: spacing.sm,
        marginBottom: spacing.lg,
      }}
    >
      <Pressable
        accessibilityHint="Buka halaman Profil"
        accessibilityLabel={`Profil ${displayName}`}
        accessibilityRole="button"
        onPress={() => router.push('/(app)/(tabs)/profile')}
        style={({ pressed }) => ({
          opacity: pressed ? 0.85 : 1,
          position: 'relative',
        })}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.headerLight,
            borderRadius: 24,
            height: 48,
            justifyContent: 'center',
            overflow: 'hidden',
            width: 48,
          }}
        >
          {showPhoto && photoUri ? (
            <Image
              accessibilityLabel={`Foto profil ${displayName}`}
              contentFit="cover"
              onError={() => setFailedPhotoUri(photoUri)}
              source={{ uri: photoUri }}
              style={{ height: 48, width: 48 }}
            />
          ) : (
            <AppText
              variant="heading"
              style={{
                color: colors.surface,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 20,
                lineHeight: 24,
              }}
            >
              {getInitial(name)}
            </AppText>
          )}
        </View>
        <View
          style={{
            backgroundColor: colors.goldBadgeBg,
            borderColor: colors.screenBackground,
            borderRadius: 6,
            borderWidth: 2,
            bottom: 0,
            height: 12,
            position: 'absolute',
            right: 0,
            width: 12,
          }}
        />
      </Pressable>

      <View style={{ flex: 1 }}>
        <AppText
          numberOfLines={1}
          variant="title"
          style={{
            color: colors.headerDark,
            fontSize: 21,
            lineHeight: 27,
          }}
        >
          Halo, {displayName}
        </AppText>
        {overallProgress !== null ? (
          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              gap: 6,
              marginTop: 2,
            }}
          >
            <SymbolView
              name={{
                ios: 'chart.bar.fill',
                android: 'bar_chart',
                web: 'bar_chart',
              }}
              size={14}
              tintColor={colors.textMuted}
            />
            <AppText
              variant="caption"
              style={{
                color: colors.textMuted,
                fontSize: 13,
                lineHeight: 18,
              }}
            >
              Progres belajar: {overallProgress}%
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function HomeMetricCard({
  label,
  value,
  symbol,
  borderColor,
  iconBgColor,
  iconTintColor,
  onPress,
}: {
  label: string;
  value: number;
  symbol: SymbolName;
  borderColor: string;
  iconBgColor: string;
  iconTintColor: string;
  onPress?: () => void;
}) {
  const card = (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor,
        borderRadius: 22,
        borderWidth: spacing.hairline,
        flex: 1,
        padding: spacing.lg,
        ...shadows.card,
      }}
    >
      <View
        accessible={false}
        style={{
          alignItems: 'flex-start',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: spacing.xs,
        }}
      >
        <AppText
          variant="metric"
          style={{
            color: colors.headerDark,
            fontSize: 32,
            lineHeight: 38,
          }}
        >
          {value}
        </AppText>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: iconBgColor,
            borderRadius: 18,
            height: 36,
            justifyContent: 'center',
            width: 36,
          }}
        >
          <SymbolView name={symbol} size={17} tintColor={iconTintColor} />
        </View>
      </View>
      <AppText
        variant="caption"
        style={{
          color: colors.textMuted,
          fontSize: 14,
          lineHeight: 19,
        }}
      >
        {label}
      </AppText>
    </View>
  );

  return onPress ? (
    <Pressable
      accessibilityLabel={`${label}: ${value}`}
      accessibilityRole="button"
      accessibilityHint="Buka halaman Pencapaian"
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.88 : 1 })}
    >
      {card}
    </Pressable>
  ) : (
    <View style={{ flex: 1 }}>{card}</View>
  );
}

function ScoreProgressCard({
  completedModuleCount,
  scoreProgress,
  onPress,
}: {
  completedModuleCount: number;
  scoreProgress: ModuleHistory | null;
  onPress: () => void;
}) {
  const comparison = scoreProgress?.comparison;

  return (
    <Pressable
      accessibilityHint="Buka halaman Riwayat"
      accessibilityLabel="Perkembangan nilai"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        marginBottom: spacing.xl,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: spacing.sheetRadius,
          borderWidth: spacing.hairline,
          padding: spacing.lg,
          ...shadows.card,
        }}
      >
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
              color: colors.roseAccent,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 12,
              letterSpacing: 0.8,
              lineHeight: 16,
              textTransform: 'uppercase',
            }}
          >
            RINGKASAN
          </AppText>
          <View
            accessible={false}
            style={{ flexDirection: 'row', gap: 4 }}
          >
            <View
              style={{
                backgroundColor: colors.headerDark,
                borderRadius: 3,
                height: 6,
                width: 6,
              }}
            />
            <View
              style={{
                backgroundColor: colors.headerDark,
                borderRadius: 3,
                height: 6,
                width: 6,
              }}
            />
            <View
              style={{
                backgroundColor: colors.headerDark,
                borderRadius: 3,
                height: 6,
                width: 6,
              }}
            />
          </View>
        </View>

        <AppText
          variant="heading"
          style={{
            color: colors.headerDark,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 20,
            lineHeight: 26,
            marginBottom: spacing.md,
          }}
        >
          Perkembangan nilai
        </AppText>

        {completedModuleCount === 0 ? (
          <AppText variant="body" style={{ color: colors.textMuted }}>
            Selesaikan satu modul untuk melihat perkembangan nilaimu.
          </AppText>
        ) : scoreProgress === null || comparison === undefined ? (
          <AppText variant="body" style={{ color: colors.textMuted }}>
            Nilai modul yang tuntas belum tersedia.
          </AppText>
        ) : (
          <View>
            <AppText
              variant="caption"
              style={{
                color: colors.textMuted,
                fontSize: 13,
                lineHeight: 18,
                marginBottom: spacing.md,
              }}
            >
              {scoreProgress.module.title}
            </AppText>
            {typeof comparison.pre_score === 'number' &&
            typeof comparison.post_score === 'number' ? (
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={{ flex: 1 }}>
                  <AppText
                    variant="caption"
                    style={{
                      color: colors.textMuted,
                      fontSize: 13,
                      lineHeight: 18,
                      marginBottom: spacing.xs,
                    }}
                  >
                    Pre-test
                  </AppText>
                  <ProgressBar
                    fillColor={colors.roseAccent}
                    label={`Skor Pre-test ${formatScore(comparison.pre_score)} poin`}
                    progress={comparison.pre_score}
                    trackColor={colors.primarySoft}
                  />
                  <AppText
                    variant="metric"
                    style={{
                      color: colors.headerDark,
                      fontSize: 24,
                      lineHeight: 30,
                      marginTop: spacing.xs,
                    }}
                  >
                    {formatScore(comparison.pre_score)}
                  </AppText>
                  <AppText
                    variant="caption"
                    style={{
                      color: colors.textMuted,
                      fontSize: 12,
                      lineHeight: 16,
                    }}
                  >
                    Poin awal
                  </AppText>
                </View>

                <View style={{ flex: 1 }}>
                  <AppText
                    variant="caption"
                    style={{
                      color: colors.textMuted,
                      fontSize: 13,
                      lineHeight: 18,
                      marginBottom: spacing.xs,
                    }}
                  >
                    Post-test
                  </AppText>
                  <ProgressBar
                    fillColor={colors.amberProgress}
                    label={`Skor Post-test ${formatScore(comparison.post_score)} poin`}
                    progress={comparison.post_score}
                    trackColor={colors.goldSoft}
                  />
                  <AppText
                    variant="metric"
                    style={{
                      color: colors.headerDark,
                      fontSize: 24,
                      lineHeight: 30,
                      marginTop: spacing.xs,
                    }}
                  >
                    {formatScore(comparison.post_score)}
                  </AppText>
                  <AppText
                    variant="caption"
                    style={{
                      color: colors.textMuted,
                      fontSize: 12,
                      lineHeight: 16,
                    }}
                  >
                    Poin akhir
                  </AppText>
                </View>
              </View>
            ) : (
              <AppText variant="body" style={{ color: colors.textMuted }}>
                Nilai pre-test atau post-test belum tersedia untuk modul ini.
              </AppText>
            )}
            {typeof comparison.score_difference === 'number' ? (
              <View
                style={{
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginTop: spacing.md,
                }}
              >
                <AppText
                  variant="bodyStrong"
                  style={{ color: colors.headerDark, fontSize: 15 }}
                >
                  {scoreDifferenceLabel(comparison.score_difference)}
                </AppText>
                <AppText
                  variant="caption"
                  style={{
                    color: colors.primary,
                    fontFamily: 'PlusJakartaSans_600SemiBold',
                    fontSize: 13,
                  }}
                >
                  Lihat riwayat →
                </AppText>
              </View>
            ) : typeof comparison.pre_score === 'number' &&
              typeof comparison.post_score === 'number' ? (
              <AppText variant="caption" style={{ marginTop: spacing.sm }}>
                Selisih nilai belum tersedia.
              </AppText>
            ) : null}
          </View>
        )}
      </View>
    </Pressable>
  );
}

function HomeBackgroundDecor() {
  return (
    <View
      pointerEvents="none"
      style={{
        bottom: 0,
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
      }}
    >
      <View
        style={{
          backgroundColor: colors.screenGlowPink,
          borderRadius: 140,
          height: 260,
          position: 'absolute',
          right: -90,
          top: -60,
          width: 260,
        }}
      />
      <View
        style={{
          backgroundColor: colors.screenGlowPink,
          borderRadius: 120,
          bottom: 120,
          height: 220,
          left: -90,
          position: 'absolute',
          width: 220,
        }}
      />
    </View>
  );
}

export default function HomeScreen() {
  const { user, profilePhotoUri } = useAuth();

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('dark');
    }, [])
  );

  const load = useCallback(async (): Promise<HomeScreenData> => {
    const [home, modules, certificates, progress] = await Promise.all([
      getHomeData(),
      getModules(),
      getCertificates(),
      getProgress(),
    ]);
    const completedModules = progress.filter(
      (item) =>
        item.post_test.status === 'completed' &&
        item.units_completed === item.units_total
    );
    const completedHistories = await Promise.all(
      completedModules.map(async (item) => ({
        history: await getModuleHistory(String(item.module.id)),
        completedAt: item.badge?.earned_at ?? null,
      }))
    );

    return {
      home,
      modules,
      certificates,
      progress,
      completedModuleCount: completedModules.length,
      overallProgress: computeOverallProgress(progress, modules),
      scoreProgress: getLatestScoreProgress(completedHistories),
    };
  }, []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: colors.screenBackground,
          backgroundImage: colors.screenGradient,
          flex: 1,
        }}
      >
        <HomeBackgroundDecor />
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
          <HomeGreetingHeader
            name={user?.name}
            overallProgress={null}
            photoUri={profilePhotoUri}
          />
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingBottom: spacing.tabBarClearance,
          }}
        >
          <LoadingState />
        </View>
      </SafeAreaView>
    );
  }

  if (state.status === 'error') {
    return (
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: colors.screenBackground,
          backgroundImage: colors.screenGradient,
          flex: 1,
        }}
      >
        <HomeBackgroundDecor />
        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
          <HomeGreetingHeader
            name={user?.name}
            overallProgress={null}
            photoUri={profilePhotoUri}
          />
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: spacing.xl,
            paddingBottom: spacing.tabBarClearance,
          }}
        >
          <ErrorState message={state.message} onRetry={retry} />
        </View>
      </SafeAreaView>
    );
  }

  const header = (
    <View>
      <HomeGreetingHeader
        name={user?.name}
        overallProgress={state.data.overallProgress}
        photoUri={profilePhotoUri}
      />
      {/* FR-L14, AC-17: unit terakhir, jumlah unit, dan progres modul dari server. */}
      <ContinueCard
        continueLearning={state.data.home.continue_learning}
        module={state.data.modules.find(
          (item) => item.id === state.data.home.continue_learning?.module_id
        )}
        progress={state.data.progress.find(
          (item) =>
            item.module.id === state.data.home.continue_learning?.module_id
        )}
      />
      <View
        style={{
          flexDirection: 'row',
          gap: spacing.md,
          marginBottom: spacing.lg,
        }}
      >
        <HomeMetricCard
          borderColor={colors.metricCheckBorder}
          iconBgColor={colors.primarySoft}
          iconTintColor={colors.headerLight}
          label="Modul selesai"
          symbol={{
            ios: 'checkmark',
            android: 'check',
            web: 'check',
          }}
          value={state.data.completedModuleCount}
        />
        <HomeMetricCard
          borderColor={colors.metricAccentBorder}
          iconBgColor={colors.goldSoft}
          iconTintColor={colors.warning}
          label="Sertifikat diraih"
          onPress={() =>
            router.push({
              pathname: '/(app)/(tabs)/achievements',
              params: { tab: 'certificates' },
            })
          }
          symbol={{
            ios: 'rosette',
            android: 'workspace_premium',
            web: 'workspace_premium',
          }}
          value={state.data.certificates.length}
        />
      </View>
      {/* FR-L24, FR-L25, FR-L26, AC-28, AC-30: nilai hanya dari API pemilik token. */}
      <ScoreProgressCard
        completedModuleCount={state.data.completedModuleCount}
        onPress={() => router.push('/(app)/(tabs)/history')}
        scoreProgress={state.data.scoreProgress}
      />
      <AppText
        variant="heading"
        style={{
          color: colors.headerDark,
          fontFamily: 'PlusJakartaSans_700Bold',
          marginBottom: spacing.md,
        }}
      >
        Daftar modul
      </AppText>
    </View>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: colors.screenBackground,
        backgroundImage: colors.screenGradient,
        flex: 1,
      }}
    >
      <HomeBackgroundDecor />
      {/* FR-L08, FR-L14: data progres dan unit lanjutan berasal dari server. */}
      <FlatList
        contentContainerStyle={{
          paddingBottom: spacing.tabBarClearance,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.md,
        }}
        data={state.data.modules}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <EmptyState
            title="Belum ada modul"
            description="Modul belajar akan tampil di sini."
          />
        }
        ListHeaderComponent={header}
        renderItem={({ item }) => <ModuleCard module={item} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
