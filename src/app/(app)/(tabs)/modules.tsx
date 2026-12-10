import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { getModules } from '../../../api/learning';
import { AppText } from '../../../components/AppText';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { MaroonSheetHeader } from '../../../components/MaroonSheetHeader';
import { ModuleCard } from '../../../components/ModuleCard';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import {
  MODULE_FILTERS,
  filterModules,
  getModuleFilterEmptyState,
  type ModuleFilterKey,
} from '../../../utils/moduleFilter';

export default function ModulesScreen() {
  const [selectedFilter, setSelectedFilter] = useState<ModuleFilterKey>('all');
  const load = useCallback(() => getModules(), []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  const filteredModules = useMemo(() => {
    if (state.status !== 'ready') return [];
    return filterModules(state.data, selectedFilter);
  }, [selectedFilter, state]);

  const handleBack = () =>
    router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/home');

  if (state.status === 'loading') {
    return (
      <MaroonSheetHeader
        eyebrow="Perjalanan belajarmu"
        onBack={handleBack}
        showCapIllustration
        title="Modul Saya"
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
        eyebrow="Perjalanan belajarmu"
        onBack={handleBack}
        showCapIllustration
        title="Modul Saya"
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

  const emptyState = getModuleFilterEmptyState(selectedFilter);

  return (
    <MaroonSheetHeader
      eyebrow="Perjalanan belajarmu"
      onBack={handleBack}
      showCapIllustration
      title="Modul Saya"
    >
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          gap: spacing.xs,
          paddingBottom: spacing.sm,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
        }}
      >
        {MODULE_FILTERS.map((filter) => {
          const selected = selectedFilter === filter.key;
          return (
            <Pressable
              key={filter.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setSelectedFilter(filter.key)}
              style={({ pressed }) => ({
                alignItems: 'center',
                backgroundColor: selected ? colors.primary : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
                borderRadius: 999,
                borderWidth: spacing.hairline,
                flexShrink: 1,
                justifyContent: 'center',
                minHeight: 40,
                opacity: pressed ? 0.88 : 1,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
              })}
            >
              <AppText
                numberOfLines={1}
                variant="caption"
                style={{
                  color: selected ? colors.surface : colors.textMuted,
                  fontFamily: selected
                    ? 'PlusJakartaSans_700Bold'
                    : 'PlusJakartaSans_600SemiBold',
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                {filter.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* FR-L08, AC-14: hanya tampilkan modul dan progres dari API. */}
      <FlatList
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: spacing.tabBarClearance,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.xs,
        }}
        data={filteredModules}
        keyExtractor={(item) => String(item.id)}
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState
              title={emptyState.emptyTitle}
              description={emptyState.emptyDescription}
            />
          </View>
        }
        renderItem={({ item }) => <ModuleCard module={item} />}
        showsVerticalScrollIndicator={false}
      />
    </MaroonSheetHeader>
  );
}
