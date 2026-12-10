import { useCallback, type ComponentProps } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { getModuleHistory } from '../../../api/history';
import { AppText } from '../../../components/AppText';
import { AttemptRow, BadgeItem } from '../../../components/HistoryComponents';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ProgressBar } from '../../../components/ProgressBar';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { spacing } from '../../../theme/spacing';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function differenceLabel(value: number | null) {
  if (value === null) return 'Belum tersedia';
  const formatted = value.toLocaleString('id-ID', {
    maximumFractionDigits: 2,
  });
  return value > 0 ? `+${formatted}` : formatted;
}

function differenceMeta(value: number | null): {
  color: string;
  backgroundColor: string;
  borderColor: string;
  symbol: SymbolName;
} {
  if (value === null) {
    return {
      color: colors.textMuted,
      backgroundColor: colors.lockedSurface,
      borderColor: colors.border,
      symbol: {
        ios: 'minus.circle',
        android: 'remove_circle_outline',
        web: 'remove_circle_outline',
      },
    };
  }
  if (value > 0) {
    return {
      color: colors.success,
      backgroundColor: colors.successSoft,
      borderColor: colors.successBorder,
      symbol: {
        ios: 'arrow.up.right',
        android: 'trending_up',
        web: 'trending_up',
      },
    };
  }
  if (value < 0) {
    return {
      color: colors.warning,
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
      symbol: {
        ios: 'arrow.down.right',
        android: 'trending_down',
        web: 'trending_down',
      },
    };
  }
  return {
    color: colors.textMuted,
    backgroundColor: colors.lockedSurface,
    borderColor: colors.border,
    symbol: {
      ios: 'equal.circle',
      android: 'trending_flat',
      web: 'trending_flat',
    },
  };
}

function unitStatusMeta(status: 'not_started' | 'in_progress' | 'completed'): {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
  symbol: SymbolName;
} {
  if (status === 'completed') {
    return {
      label: 'Selesai',
      color: colors.success,
      backgroundColor: colors.successSoft,
      borderColor: colors.successBorder,
      symbol: {
        ios: 'checkmark.circle.fill',
        android: 'check_circle',
        web: 'check_circle',
      },
    };
  }
  if (status === 'in_progress') {
    return {
      label: 'Sedang dipelajari',
      color: colors.warning,
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
      symbol: {
        ios: 'clock.fill',
        android: 'schedule',
        web: 'schedule',
      },
    };
  }
  return {
    label: 'Belum dimulai',
    color: colors.textMuted,
    backgroundColor: colors.lockedSurface,
    borderColor: colors.border,
    symbol: {
      ios: 'circle',
      android: 'radio_button_unchecked',
      web: 'radio_button_unchecked',
    },
  };
}

export default function ModuleHistoryScreen() {
  const params = useLocalSearchParams<{ moduleId?: string }>();
  const moduleId = firstParam(params.moduleId);
  // FR-L24, FR-L25, AC-29: riwayat dan perbandingan memakai nilai dari server.
  const load = useCallback(async () => {
    if (!moduleId) throw new Error('Modul tidak dapat ditemukan.');
    return getModuleHistory(moduleId);
  }, [moduleId]);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState message="Memuat riwayat modul..." />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState
          message="Riwayat modul belum bisa dimuat. Silakan coba lagi."
          onRetry={retry}
        />
      </ScreenContainer>
    );
  }

  const { attempts, badge, comparison, module, units } = state.data;
  const diffMeta = differenceMeta(comparison.score_difference);
  const completedUnits = units.filter((unit) => unit.status === 'completed').length;
  const unitProgressPercent =
    units.length > 0 ? Math.round((completedUnits / units.length) * 100) : 0;
  const isDeclined =
    comparison.score_difference !== null && comparison.score_difference < 0;

  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        Riwayat {module.title}
      </AppText>

      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Semua pengerjaan
      </AppText>
      {attempts.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat pengerjaan"
          description="Mulai belajar untuk membuka kesempatan mencoba tes."
        />
      ) : (
        attempts.map((attempt) => (
          <AttemptRow key={attempt.id} attempt={attempt} />
        ))
      )}

      <Card
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: spacing.md,
          padding: spacing.md,
        }}
      >
        <AppText variant="bodyStrong">Selisih</AppText>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: diffMeta.backgroundColor,
            borderColor: diffMeta.borderColor,
            borderRadius: spacing.pillRadius,
            borderWidth: spacing.hairline,
            flexDirection: 'row',
            gap: spacing.xxs,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xxs,
          }}
        >
          <SymbolView
            name={diffMeta.symbol}
            size={15}
            tintColor={diffMeta.color}
          />
          <AppText
            variant="bodyStrong"
            style={{
              color: diffMeta.color,
              fontSize: 15,
              lineHeight: 20,
            }}
          >
            {differenceLabel(comparison.score_difference)}
          </AppText>
        </View>
      </Card>

      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.headerDark,
          backgroundImage: colors.headerGradient,
          borderRadius: spacing.cardRadius,
          flexDirection: 'row',
          gap: spacing.md,
          marginBottom: spacing.lg,
          padding: spacing.lg,
          ...shadows.card,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.goldBadgeBg,
            borderRadius: 22,
            height: 44,
            justifyContent: 'center',
            width: 44,
          }}
        >
          <SymbolView
            name={{
              ios: isDeclined ? 'flame.fill' : 'heart.fill',
              android: isDeclined ? 'local_fire_department' : 'favorite',
              web: isDeclined ? 'local_fire_department' : 'favorite',
            }}
            size={22}
            tintColor={colors.headerDark}
          />
        </View>
        <AppText
          variant="bodyStrong"
          style={{
            color: colors.surface,
            flex: 1,
          }}
        >
          {isDeclined
            ? 'Terus semangat, pengerjaan berikutnya bisa lebih baik.'
            : 'Terima kasih sudah terus belajar.'}
        </AppText>
      </View>

      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Rekap unit
      </AppText>
      {units.length === 0 ? (
        <EmptyState title="Unit belajar belum tersedia." />
      ) : (
        <Card style={{ marginBottom: spacing.lg, padding: spacing.md }}>
          <View style={{ marginBottom: spacing.md }}>
            <View
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginBottom: spacing.xs,
              }}
            >
              <AppText variant="caption">
                {completedUnits} dari {units.length} unit selesai
              </AppText>
              <AppText
                variant="caption"
                style={{
                  color: colors.primary,
                  fontFamily: 'PlusJakartaSans_700Bold',
                }}
              >
                {unitProgressPercent}%
              </AppText>
            </View>
            <ProgressBar
              label={`Rekap unit ${completedUnits} dari ${units.length} selesai`}
              progress={unitProgressPercent}
            />
          </View>
          {units.map((unit, index) => {
            const meta = unitStatusMeta(unit.status);
            const isLast = index === units.length - 1;
            return (
              <View
                key={unit.id}
                style={{
                  alignItems: 'center',
                  borderBottomColor: colors.border,
                  borderBottomWidth: isLast ? 0 : spacing.hairline,
                  flexDirection: 'row',
                  gap: spacing.sm,
                  justifyContent: 'space-between',
                  paddingVertical: spacing.sm,
                }}
              >
                <View
                  style={{
                    alignItems: 'center',
                    flex: 1,
                    flexDirection: 'row',
                    gap: spacing.xs,
                  }}
                >
                  <SymbolView
                    name={meta.symbol}
                    size={18}
                    tintColor={meta.color}
                  />
                  <AppText
                    variant="bodyStrong"
                    style={{
                      flex: 1,
                      fontSize: 15,
                      lineHeight: 21,
                    }}
                  >
                    {unit.title}
                  </AppText>
                </View>
                <View
                  style={{
                    backgroundColor: meta.backgroundColor,
                    borderColor: meta.borderColor,
                    borderRadius: spacing.pillRadius,
                    borderWidth: spacing.hairline,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 3,
                  }}
                >
                  <AppText
                    variant="caption"
                    style={{
                      color: meta.color,
                      fontFamily: 'PlusJakartaSans_600SemiBold',
                      fontSize: 12,
                      lineHeight: 16,
                    }}
                  >
                    {meta.label}
                  </AppText>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Lencana
      </AppText>
      {badge ? (
        <BadgeItem badge={badge} />
      ) : (
        <EmptyState
          title="Lencana belum diperoleh"
          description="Selesaikan semua unit dan post-test untuk mendapatkannya."
        />
      )}
      <Button
        title="Kembali ke riwayat"
        variant="secondary"
        onPress={() => router.replace('/(app)/(tabs)/history')}
      />
    </ScreenContainer>
  );
}
