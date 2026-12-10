import { useCallback } from 'react';
import { FlatList } from 'react-native';
import { getModules } from '../../../api/learning';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ModuleCard } from '../../../components/ModuleCard';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { spacing } from '../../../theme/spacing';

export default function ModulesScreen() {
  const load = useCallback(() => getModules(), []);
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

  return (
    <ScreenContainer scroll={false}>
      {/* FR-L08, AC-14: hanya tampilkan modul dan progres dari API. */}
      <FlatList
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
        data={state.data}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <EmptyState
            title="Belum ada modul"
            description="Modul belajar akan tampil di sini."
          />
        }
        ListHeaderComponent={
          <AppText variant="title" style={{ marginBottom: spacing.lg }}>
            Modul
          </AppText>
        }
        renderItem={({ item }) => <ModuleCard module={item} />}
        showsVerticalScrollIndicator={false}
      />
    </ScreenContainer>
  );
}
