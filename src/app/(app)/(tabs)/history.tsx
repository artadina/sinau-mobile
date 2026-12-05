import { useCallback } from 'react';
import { router } from 'expo-router';
import { getBadges, getProgress } from '../../../api/history';
import type { Badge, ProgressModule } from '../../../api/history';
import { BadgeItem, ModuleHistoryCard } from '../../../components/HistoryComponents';
import { AppText } from '../../../components/AppText';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useApiData } from '../../../hooks/useApiData';
import { spacing } from '../../../theme/spacing';

export default function HistoryScreen() {
  // FR-L26, FR-L27: modul dan lencana ditampilkan dari respons server.
  const load = useCallback(async () => {
    const [modules, badges]: [ProgressModule[], Badge[]] = await Promise.all([
      getProgress(),
      getBadges(),
    ]);
    return { modules, badges };
  }, []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState message="Memuat riwayat dan perkembangan..." />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState
          message="Riwayat belum bisa dimuat. Silakan coba lagi."
          onRetry={retry}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.lg }}>
        Riwayat dan Perkembangan
      </AppText>
      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Modul saya
      </AppText>
      {state.data.modules.length === 0 ? (
        <EmptyState
          title="Belum ada modul yang tersedia"
          description="Modul belajar akan muncul di sini saat sudah tersedia."
        />
      ) : (
        state.data.modules.map((item) => (
          <ModuleHistoryCard
            key={item.module.id}
            item={item}
            onPress={() => {
              if (item.attempt_count === 0) {
                router.push({
                  pathname: '/modules/[moduleId]',
                  params: { moduleId: String(item.module.id) },
                });
                return;
              }
              router.push({
                pathname: '/history/[moduleId]',
                params: { moduleId: String(item.module.id) },
              });
            }}
          />
        ))
      )}
      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Lencana
      </AppText>
      {state.data.badges.length === 0 ? (
        <EmptyState
          title="Belum ada lencana"
          description="Selesaikan semua unit dan post-test untuk mendapatkannya."
        />
      ) : (
        state.data.badges.map((badge) => (
          <BadgeItem key={badge.id} badge={badge} />
        ))
      )}
    </ScreenContainer>
  );
}
