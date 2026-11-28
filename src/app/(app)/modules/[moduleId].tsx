import { useCallback } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { getModuleDetail } from '../../../api/learning';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { UnitRow } from '../../../components/UnitRow';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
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
  const unfinishedUnits = module.units.filter(
    (unit) => unit.status !== 'selesai'
  );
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
      <Card>
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          Pre-test
        </AppText>
        <StatusBadge status={module.pre_test.status} />
        {!preTestComplete ? (
          <AppText
            variant="body"
            style={{ marginTop: spacing.sm, marginBottom: spacing.sm }}
          >
            Kerjakan pre-test dulu supaya materi terbuka.
          </AppText>
        ) : null}
        <ButtonDisabled />
      </Card>
      <Card>
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          Post-test
        </AppText>
        <StatusBadge status={module.post_test.status} />
        {module.post_test.status === 'terkunci' && unfinishedUnits.length > 0 ? (
          <AppText variant="body" style={{ marginTop: spacing.sm }}>
            Unit yang masih tersisa: {unfinishedUnits.map((unit) => unit.title).join(', ')}.
          </AppText>
        ) : null}
      </Card>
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

function ButtonDisabled() {
  return (
    <View
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      style={{
        alignItems: 'center',
        backgroundColor: colors.disabled,
        borderRadius: spacing.buttonRadius,
        justifyContent: 'center',
        minHeight: spacing.buttonHeight,
      }}
    >
      <AppText variant="button" style={{ color: colors.textMuted }}>
        Segera hadir
      </AppText>
    </View>
  );
}
