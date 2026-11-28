import { useCallback } from 'react';
import { FlatList, View } from 'react-native';
import { getHomeData, getModules, type HomeData, type ModuleSummary } from '../../../api/learning';
import { useAuth } from '../../../auth/AuthProvider';
import { ContinueCard } from '../../../components/ContinueCard';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ModuleCard } from '../../../components/ModuleCard';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { spacing } from '../../../theme/spacing';

type HomeScreenData = {
  home: HomeData;
  modules: ModuleSummary[];
};

export default function HomeScreen() {
  const { user } = useAuth();
  const load = useCallback(async (): Promise<HomeScreenData> => {
    const [home, modules] = await Promise.all([getHomeData(), getModules()]);
    return { home, modules };
  }, []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState message={state.message} onRetry={retry} />
      </ScreenContainer>
    );
  }

  const header = (
    <View>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        Halo, {user?.name ?? ''}
      </AppText>
      {/* FR-L14, AC-17: kartu lanjutan memakai data terakhir dari server. */}
      <ContinueCard continueLearning={state.data.home.continue_learning} />
      <AppText variant="heading" style={{ marginBottom: spacing.md }}>
        Daftar modul
      </AppText>
    </View>
  );

  return (
    <ScreenContainer scroll={false}>
      {/* FR-L08, FR-L14: angka progres dan unit lanjutan berasal dari server. */}
      <FlatList
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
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
    </ScreenContainer>
  );
}
