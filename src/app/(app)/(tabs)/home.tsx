import { useCallback, type ComponentProps } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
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
import { MaroonSheetHeader } from '../../../components/MaroonSheetHeader';
import { ModuleCard } from '../../../components/ModuleCard';
import { Card } from '../../../components/Card';
import { ProgressBar } from '../../../components/ProgressBar';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import type { CertificateRecord } from '../../../utils/certificates';

type HomeScreenData = {
  home: HomeData;
  modules: ModuleSummary[];
  certificates: CertificateRecord[];
  progress: ProgressModule[];
  completedModuleCount: number;
  scoreProgress: ModuleHistory | null;
};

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

function HomeMetricCard({
  label,
  value,
  symbol,
  onPress,
}: {
  label: string;
  value: number;
  symbol: ComponentProps<typeof SymbolView>['name'];
  onPress?: () => void;
}) {
  const content = (
    <Card style={{ flex: 1, marginBottom: 0 }}>
      <View
        accessible={false}
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <AppText variant="metric">{value}</AppText>
          <AppText variant="caption">{label}</AppText>
        </View>
        <SymbolView
          name={symbol}
          size={spacing.iconSize}
          tintColor={colors.primary}
        />
      </View>
    </Card>
  );

  return onPress ? (
    <Pressable
      accessibilityLabel={`${label}: ${value}`}
      accessibilityRole="button"
      accessibilityHint="Buka halaman Pencapaian"
      onPress={onPress}
      style={{ flex: 1 }}
    >
      {content}
    </Pressable>
  ) : (
    <View style={{ flex: 1 }}>{content}</View>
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
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
    >
      <Card>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: spacing.xxs,
          }}
        >
          <AppText variant="caption" style={{ color: colors.rose }}>
            RINGKASAN
          </AppText>
          <AppText variant="caption" style={{ color: colors.primary }}>
            Lihat riwayat →
          </AppText>
        </View>
        <AppText variant="bodyStrong" style={{ marginBottom: spacing.sm }}>
          Perkembangan nilai
        </AppText>
      {completedModuleCount === 0 ? (
        <AppText variant="body">
          Selesaikan satu modul untuk melihat perkembangan nilaimu
        </AppText>
      ) : scoreProgress === null || comparison === undefined ? (
        <AppText variant="body">
          Nilai modul yang tuntas belum tersedia.
        </AppText>
      ) : (
        <View>
          <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
            {scoreProgress.module.title}
          </AppText>
          {typeof comparison.pre_score === 'number' &&
          typeof comparison.post_score === 'number' ? (
            <View style={{ gap: spacing.sm }}>
              <View>
                <AppText variant="caption" style={{ marginBottom: spacing.xxs }}>
                  Pre-test · {formatScore(comparison.pre_score)} poin
                </AppText>
                <ProgressBar
                  label={`Skor Pre-test ${formatScore(comparison.pre_score)} poin`}
                  progress={comparison.pre_score}
                />
              </View>
              <View>
                <AppText variant="caption" style={{ marginBottom: spacing.xxs }}>
                  Post-test · {formatScore(comparison.post_score)} poin
                </AppText>
                <ProgressBar
                  fillColor={colors.success}
                  label={`Skor Post-test ${formatScore(comparison.post_score)} poin`}
                  progress={comparison.post_score}
                />
              </View>
            </View>
          ) : (
            <AppText variant="body">
              Nilai pre-test atau post-test belum tersedia untuk modul ini.
            </AppText>
          )}
          {typeof comparison.score_difference === 'number' ? (
            <AppText
              variant="bodyStrong"
              style={{ marginTop: spacing.sm }}
            >
              {scoreDifferenceLabel(comparison.score_difference)}
            </AppText>
          ) : typeof comparison.pre_score === 'number' &&
            typeof comparison.post_score === 'number' ? (
            <AppText variant="caption" style={{ marginTop: spacing.sm }}>
              Selisih nilai belum tersedia.
            </AppText>
          ) : null}
        </View>
      )}
      </Card>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { user } = useAuth();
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
      scoreProgress: getLatestScoreProgress(completedHistories),
    };
  }, []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <MaroonSheetHeader
        eyebrow="Selamat datang"
        title={`Halo, ${user?.name ?? ''}`}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingBottom: spacing.tabBarClearance,
          }}
        >
          <LoadingState />
        </View>
      </MaroonSheetHeader>
    );
  }

  if (state.status === 'error') {
    return (
      <MaroonSheetHeader
        eyebrow="Selamat datang"
        title={`Halo, ${user?.name ?? ''}`}
      >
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
      </MaroonSheetHeader>
    );
  }

  const header = (
    <View>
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
          gap: spacing.sm,
          marginBottom: spacing.md,
        }}
      >
        <HomeMetricCard
          label="Modul selesai"
          value={state.data.completedModuleCount}
          symbol={{
            ios: 'checkmark.seal.fill',
            android: 'task_alt',
            web: 'task_alt',
          }}
        />
        <HomeMetricCard
          label="Sertifikat diraih"
          value={state.data.certificates.length}
          symbol={{
            ios: 'rosette',
            android: 'workspace_premium',
            web: 'workspace_premium',
          }}
          onPress={() =>
            router.push({
              pathname: '/(app)/(tabs)/achievements',
              params: { tab: 'certificates' },
            })
          }
        />
      </View>
      {/* FR-L24, FR-L25, FR-L26, AC-28, AC-30: nilai hanya dari API pemilik token. */}
      <ScoreProgressCard
        completedModuleCount={state.data.completedModuleCount}
        onPress={() => router.push('/(app)/(tabs)/history')}
        scoreProgress={state.data.scoreProgress}
      />
      <AppText variant="heading" style={{ marginBottom: spacing.md }}>
        Daftar modul
      </AppText>
    </View>
  );

  return (
    <MaroonSheetHeader
      eyebrow="Selamat datang"
      title={`Halo, ${user?.name ?? ''}`}
    >
      {/* FR-L08, FR-L14: data progres dan unit lanjutan berasal dari server. */}
      <FlatList
        contentContainerStyle={{
          padding: spacing.xl,
          paddingBottom: spacing.tabBarClearance,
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
    </MaroonSheetHeader>
  );
}
