import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { getModuleDetail } from '../../../api/learning';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TestEntryCard } from '../../../components/TestEntryCard';
import { UnitRow } from '../../../components/UnitRow';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { spacing } from '../../../theme/spacing';

export default function ModuleDetailScreen() {
  const { moduleId: routeModuleId } = useLocalSearchParams<{
    moduleId: string;
  }>();
  const moduleId = Array.isArray(routeModuleId)
    ? routeModuleId[0]
    : routeModuleId;
  const load = useCallback(() => {
    if (!moduleId) throw new Error('Modul tidak dapat ditemukan.');
    return getModuleDetail(moduleId);
  }, [moduleId]);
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

  const module = state.data;
  const preTestComplete =
    module.pre_test.status === 'selesai' ||
    module.pre_test.status === 'completed';
  const listHeader = (
    <View>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        {module.title}
      </AppText>
      <Card>
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          Tujuan belajar
        </AppText>
        <AppText variant="body">{module.learning_objectives}</AppText>
      </Card>
      {/* FR-L17, FR-L18, AC-19, AC-20, AC-27: the server determines test actions and lock reasons. */}
      <TestEntryCard moduleId={String(module.id)} type="pre" />
      <TestEntryCard moduleId={String(module.id)} type="post" />
      <AppText variant="heading" style={{ marginBottom: spacing.md }}>
        Daftar unit
      </AppText>
    </View>
  );

  return (
    <ScreenContainer scroll={false}>
      {/* FR-L09, AB-03: status akses unit mengikuti status pre-test server. */}
      <FlatList
        contentContainerStyle={{ paddingBottom: spacing.xxxl }}
        data={module.units}
        keyExtractor={(unit) => String(unit.id)}
        ListEmptyComponent={
          <EmptyState
            title="Belum ada unit"
            description="Unit belajar untuk modul ini belum tersedia."
          />
        }
        ListHeaderComponent={listHeader}
        renderItem={({ item }) => (
          <UnitRow
            unit={item}
            moduleId={module.id}
            locked={!preTestComplete}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </ScreenContainer>
  );
}
