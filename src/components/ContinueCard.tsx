import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { Card } from './Card';
import { AppText } from './AppText';
import { Button } from './Button';
import { ProgressBar } from './ProgressBar';
import { formatDuration } from '../utils/formatDuration';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import type { HomeData, ModuleSummary } from '../api/learning';
import type { ProgressModule } from '../api/history';

function LearningBookIllustration() {
  return (
    <View
      accessible={false}
      style={{
        alignItems: 'center',
        height: 112,
        justifyContent: 'center',
        width: 112,
      }}
    >
      <View
        style={{
          backgroundColor: colors.heroGlow,
          borderRadius: 56,
          height: 112,
          position: 'absolute',
          width: 112,
        }}
      />
      <View
        style={{
          backgroundColor: colors.goldBadgeBg,
          borderRadius: 4,
          height: 8,
          left: 12,
          position: 'absolute',
          top: 12,
          width: 8,
        }}
      />
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 2,
          height: 6,
          opacity: 0.9,
          position: 'absolute',
          right: 10,
          top: 16,
          transform: [{ rotate: '45deg' }],
          width: 6,
        }}
      />
      <View
        style={{
          alignItems: 'center',
          justifyContent: 'flex-end',
          height: 76,
          width: 84,
        }}
      >
        <View
          style={{
            backgroundColor: colors.amberProgress,
            borderRadius: 6,
            height: 46,
            position: 'absolute',
            top: 4,
            transform: [{ rotate: '45deg' }, { scaleX: 1.05 }],
            width: 46,
          }}
        />
        <View
          style={{
            backgroundColor: colors.surface,
            borderBottomLeftRadius: 6,
            borderBottomRightRadius: 6,
            borderTopLeftRadius: 12,
            borderTopRightRadius: 12,
            flexDirection: 'row',
            height: 52,
            justifyContent: 'space-between',
            overflow: 'hidden',
            paddingHorizontal: 6,
            paddingTop: 10,
            width: 78,
          }}
        >
          <View
            style={{
              backgroundColor: colors.primaryMutedText,
              borderRadius: 2,
              height: 36,
              opacity: 0.45,
              width: 10,
            }}
          />
          <View
            style={{
              backgroundColor: colors.primaryMutedText,
              borderRadius: 2,
              height: 36,
              opacity: 0.45,
              width: 10,
            }}
          />
        </View>
        <View
          style={{
            backgroundColor: colors.roseBadge,
            borderColor: colors.surface,
            borderRadius: 8,
            borderWidth: 2,
            bottom: 4,
            gap: 5,
            justifyContent: 'center',
            paddingHorizontal: 10,
            paddingVertical: 8,
            position: 'absolute',
            width: 46,
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 2,
              height: 3,
              width: '100%',
            }}
          />
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 2,
              height: 3,
              width: '80%',
            }}
          />
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 2,
              height: 3,
              width: '60%',
            }}
          />
        </View>
      </View>
    </View>
  );
}

export function ContinueCard({
  continueLearning,
  module,
  progress,
}: {
  continueLearning: HomeData['continue_learning'];
  module?: ModuleSummary;
  progress?: ProgressModule;
}) {
  if (!continueLearning) {
    return (
      <Card
        style={{
          borderRadius: spacing.sheetRadius,
          marginBottom: spacing.lg,
          padding: spacing.xl,
        }}
      >
        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: colors.primarySoft,
            borderRadius: spacing.pillRadius,
            marginBottom: spacing.sm,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xxs,
          }}
        >
          <AppText
            variant="caption"
            style={{
              color: colors.primary,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 11,
              letterSpacing: 0.7,
              lineHeight: 15,
              textTransform: 'uppercase',
            }}
          >
            Mulai belajar
          </AppText>
        </View>
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          Pilih modul untuk mulai
        </AppText>
        <AppText variant="body" style={{ marginBottom: spacing.md }}>
          Pilih modul yang ingin kamu pelajari.
        </AppText>
        <Button
          title="Mulai belajar"
          onPress={() => router.push('/modules')}
        />
      </Card>
    );
  }

  const currentUnitIndex =
    progress && progress.units_total > 0
      ? Math.min(progress.units_completed + 1, progress.units_total)
      : null;

  const openContinueUnit = () =>
    router.push({
      pathname: '/units/[unitId]',
      params: {
        unitId: String(continueLearning.unit_id),
        moduleId: String(continueLearning.module_id),
        title: continueLearning.unit_title,
      },
    });

  return (
    <Pressable
      accessibilityHint="Lanjutkan unit belajar terakhir"
      accessibilityLabel={`Lanjutkan belajar ${continueLearning.module_title}, ${continueLearning.unit_title}`}
      accessibilityRole="button"
      onPress={openContinueUnit}
      style={({ pressed }) => ({
        marginBottom: spacing.lg,
        opacity: pressed ? 0.92 : 1,
      })}
    >
      <View
        style={{
          backgroundColor: colors.headerDark,
          backgroundImage: colors.headerGradient,
          borderRadius: spacing.sheetRadius,
          overflow: 'hidden',
          padding: spacing.xl,
          ...shadows.floatingBar,
        }}
      >
        <View
          pointerEvents="none"
          style={{
            backgroundColor: colors.glassFillSubtle,
            borderRadius: 110,
            height: 200,
            position: 'absolute',
            right: -46,
            bottom: -56,
            width: 200,
          }}
        />
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
          }}
        >
          <View style={{ flex: 1 }}>
            <View
              style={{
                alignSelf: 'flex-start',
                backgroundColor: colors.glassFillStrong,
                borderRadius: spacing.pillRadius,
                marginBottom: spacing.md,
                paddingHorizontal: spacing.sm,
                paddingVertical: 5,
              }}
            >
              <AppText
                variant="caption"
                style={{
                  color: colors.surface,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 11,
                  letterSpacing: 0.7,
                  lineHeight: 15,
                  textTransform: 'uppercase',
                }}
              >
                Lanjutkan belajar
              </AppText>
            </View>
            <AppText
              variant="heading"
              style={{
                color: colors.surface,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 21,
                lineHeight: 27,
              }}
            >
              {continueLearning.module_title}
            </AppText>
            {progress && progress.units_total > 0 && currentUnitIndex !== null ? (
              <AppText
                variant="caption"
                style={{
                  color: colors.primaryMutedText,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  fontSize: 14,
                  lineHeight: 20,
                  marginTop: spacing.xs,
                }}
              >
                Unit {currentUnitIndex} dari {progress.units_total}
              </AppText>
            ) : null}
            <AppText
              numberOfLines={2}
              variant="caption"
              style={{
                color: colors.primarySoft,
                fontSize: 13,
                lineHeight: 18,
                marginTop: 2,
              }}
            >
              {continueLearning.unit_title}
              {continueLearning.remaining_duration !== null
                ? ` · Sisa ${formatDuration(continueLearning.remaining_duration)}`
                : ''}
            </AppText>
            {module ? (
              <View style={{ marginTop: spacing.md }}>
                <ProgressBar
                  fillColor={colors.amberProgress}
                  label={`Progres modul ${module.progress_percentage}%`}
                  progress={module.progress_percentage}
                  trackColor={colors.trackOnDark}
                />
              </View>
            ) : null}
          </View>
          <LearningBookIllustration />
        </View>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            marginTop: spacing.md,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.heroButtonDark,
              borderRadius: 22,
              height: 44,
              justifyContent: 'center',
              width: 44,
            }}
          >
            <SymbolView
              name={{
                ios: 'arrow.right',
                android: 'arrow_forward',
                web: 'arrow_forward',
              }}
              size={18}
              tintColor={colors.surface}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
