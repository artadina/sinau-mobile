import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import { formatDuration } from '../utils/formatDuration';
import type {
  TimelineStepItem,
  TimelineStepStatus,
} from '../utils/moduleDetailTimeline';
import { AppText } from './AppText';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

function stepStatusMeta(
  status: TimelineStepStatus,
  highlighted: boolean
): {
  label: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  nodeBg: string;
  nodeBorder: string;
  nodeIconTint: string;
  symbol: SymbolName;
} {
  if (status === 'selesai') {
    return {
      label: 'Selesai',
      chipBg: colors.successSoft,
      chipBorder: colors.successBorder,
      chipText: colors.success,
      nodeBg: colors.successSoft,
      nodeBorder: colors.success,
      nodeIconTint: colors.success,
      symbol: {
        ios: 'checkmark.circle.fill',
        android: 'check_circle',
        web: 'check_circle',
      },
    };
  }
  if (status === 'sedang' || highlighted) {
    return {
      label: status === 'sedang' ? 'Sedang dipelajari' : 'Siap dikerjakan',
      chipBg: colors.goldBadgeBg,
      chipBorder: colors.goldBadgeBg,
      chipText: colors.headerDark,
      nodeBg: colors.primary,
      nodeBorder: colors.primary,
      nodeIconTint: colors.surface,
      symbol: {
        ios: 'play.fill',
        android: 'play_arrow',
        web: 'play_arrow',
      },
    };
  }
  if (status === 'terkunci') {
    return {
      label: 'Terkunci',
      chipBg: colors.surface,
      chipBorder: colors.border,
      chipText: colors.textMuted,
      nodeBg: colors.lockedSurface,
      nodeBorder: colors.lockedRing,
      nodeIconTint: colors.textMuted,
      symbol: {
        ios: 'lock.fill',
        android: 'lock',
        web: 'lock',
      },
    };
  }
  return {
    label: 'Belum dimulai',
    chipBg: colors.primarySoft,
    chipBorder: colors.primaryBorder,
    chipText: colors.primary,
    nodeBg: colors.primarySoft,
    nodeBorder: colors.primary,
    nodeIconTint: colors.primary,
    symbol: {
      ios: 'circle',
      android: 'radio_button_unchecked',
      web: 'radio_button_unchecked',
    },
  };
}

function stepKindMeta(kind: TimelineStepItem['kind']): {
  symbol: SymbolName;
} | null {
  if (kind === 'pre_test') {
    return {
      symbol: {
        ios: 'list.bullet.clipboard.fill',
        android: 'assignment',
        web: 'assignment',
      },
    };
  }
  if (kind === 'post_test') {
    return {
      symbol: {
        ios: 'checkmark.seal.fill',
        android: 'fact_check',
        web: 'fact_check',
      },
    };
  }
  return null;
}

function stepMetaLine(step: TimelineStepItem): string | null {
  const parts: string[] = [];
  if (step.kind === 'pre_test' || step.kind === 'post_test') {
    if (typeof step.questionCount === 'number') {
      parts.push(`${step.questionCount} soal`);
    }
    if (typeof step.estimatedMinutes === 'number') {
      parts.push(`${step.estimatedMinutes} menit`);
    }
  } else {
    if (typeof step.durationSeconds === 'number' && step.durationSeconds > 0) {
      parts.push(formatDuration(step.durationSeconds));
    }
    if (step.hasReading) {
      parts.push('Bacaan');
    }
    if (typeof step.quizQuestionCount === 'number') {
      parts.push(`${step.quizQuestionCount} soal kuis`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function ModuleTimelineStep({
  step,
  isFirst,
  isLast,
  highlighted = false,
  archived = false,
  onPress,
}: {
  step: TimelineStepItem;
  isFirst: boolean;
  isLast: boolean;
  highlighted?: boolean;
  archived?: boolean;
  onPress?: () => void;
}) {
  const isHighlighted = !step.locked && (step.status === 'sedang' || highlighted);
  const meta = stepStatusMeta(step.status, isHighlighted);
  const testMeta = stepKindMeta(step.kind);
  const infoLine = stepMetaLine(step);
  const canPress = !step.locked && !archived && Boolean(onPress);
  const isCompletedUnit =
    step.kind === 'unit' && step.status === 'selesai' && !archived;

  const cardBg = isHighlighted
    ? colors.headerDark
    : step.locked
      ? colors.lockedSurface
      : colors.surface;
  const cardBorder = isHighlighted
    ? colors.headerDark
    : step.status === 'belum'
      ? colors.primaryBorder
      : colors.border;
  const titleColor = isHighlighted
    ? colors.surface
    : step.locked
      ? colors.textMuted
      : colors.text;
  const mutedColor = isHighlighted
    ? colors.primaryMutedText
    : colors.textMuted;

  const stepLabelPrefix =
    step.kind === 'pre_test'
      ? 'Evaluasi awal'
      : step.kind === 'post_test'
        ? 'Evaluasi akhir'
        : `Unit ${step.sequenceOrder ?? ''}`.trim();

  const cardContent = (
    <View
      style={{
        backgroundColor: cardBg,
        borderColor: cardBorder,
        borderRadius: spacing.cardRadius,
        borderWidth: spacing.hairline,
        opacity: step.locked ? 0.85 : 1,
        padding: spacing.md,
        ...shadows.card,
      }}
    >
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xs,
          justifyContent: 'space-between',
          marginBottom: spacing.xs,
        }}
      >
        {testMeta ? (
          <View
            style={{
              alignItems: 'center',
              backgroundColor: isHighlighted
                ? colors.glassFillLight
                : step.locked
                  ? colors.surface
                  : colors.primarySoft,
              borderColor: isHighlighted
                ? colors.glassBorderLight
                : step.locked
                  ? colors.border
                  : colors.primaryBorder,
              borderRadius: spacing.pillRadius,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              gap: spacing.xxs,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
            }}
          >
            <SymbolView
              name={testMeta.symbol}
              size={spacing.sm}
              tintColor={
                isHighlighted
                  ? colors.goldBadgeBg
                  : step.locked
                    ? colors.textMuted
                    : colors.primary
              }
            />
            <AppText
              variant="caption"
              style={{
                color: isHighlighted
                  ? colors.surface
                  : step.locked
                    ? colors.textMuted
                    : colors.primary,
                fontFamily: 'PlusJakartaSans_700Bold',
              }}
            >
              {stepLabelPrefix}
            </AppText>
          </View>
        ) : (
          <AppText
            variant="caption"
            style={{
              color: mutedColor,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            {stepLabelPrefix}
          </AppText>
        )}
        <View
          style={{
            alignItems: 'center',
            backgroundColor: meta.chipBg,
            borderColor: meta.chipBorder,
            borderRadius: spacing.pillRadius,
            borderWidth: spacing.hairline,
            flexDirection: 'row',
            gap: spacing.xxs,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xxs,
          }}
        >
          <SymbolView
            name={meta.symbol}
            size={spacing.sm}
            tintColor={meta.chipText}
          />
          <AppText
            variant="caption"
            style={{
              color: meta.chipText,
              fontFamily: 'PlusJakartaSans_700Bold',
            }}
          >
            {meta.label}
          </AppText>
        </View>
      </View>

      {testMeta ? (
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
          }}
        >
          <View
            accessible={false}
            style={{
              alignItems: 'center',
              backgroundColor: isHighlighted
                ? colors.glassFillLight
                : step.locked
                  ? colors.surface
                  : colors.primarySoft,
              borderColor: isHighlighted
                ? colors.glassBorderLight
                : step.locked
                  ? colors.border
                  : colors.primaryBorder,
              borderRadius: spacing.inputRadius,
              borderWidth: spacing.hairline,
              height: 40,
              justifyContent: 'center',
              width: 40,
            }}
          >
            <SymbolView
              name={testMeta.symbol}
              size={20}
              tintColor={
                isHighlighted
                  ? colors.goldBadgeBg
                  : step.locked
                    ? colors.textMuted
                    : colors.primary
              }
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" style={{ color: titleColor }}>
              {step.title}
            </AppText>
            {infoLine ? (
              <AppText
                variant="caption"
                style={{
                  color: mutedColor,
                  marginTop: spacing.xxs,
                }}
              >
                {infoLine}
              </AppText>
            ) : null}
          </View>
        </View>
      ) : (
        <>
          <AppText variant="bodyStrong" style={{ color: titleColor }}>
            {step.title}
          </AppText>

          {infoLine ? (
            <AppText
              variant="caption"
              style={{
                color: mutedColor,
                marginTop: spacing.xxs,
              }}
            >
              {infoLine}
            </AppText>
          ) : null}
        </>
      )}

      {step.locked && step.lockReason ? (
        <AppText
          variant="caption"
          style={{
            color: colors.textMuted,
            marginTop: spacing.xs,
          }}
        >
          {step.lockReason}
        </AppText>
      ) : null}

      {isCompletedUnit ? (
        <AppText
          variant="caption"
          style={{
            color: colors.textMuted,
            marginTop: spacing.xs,
          }}
        >
          Kamu bisa mengulang materi kapan saja.
        </AppText>
      ) : null}
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      <View style={{ alignItems: 'center', width: spacing.xxl }}>
        <View
          style={{
            backgroundColor: isFirst
              ? 'transparent'
              : step.status === 'selesai'
                ? colors.primary
                : colors.border,
            height: spacing.md,
            width: spacing.hairline * 2,
          }}
        />
        <View
          style={{
            alignItems: 'center',
            backgroundColor: meta.nodeBg,
            borderColor: meta.nodeBorder,
            borderRadius: spacing.cardRadius,
            borderWidth: spacing.hairline,
            height: spacing.xxl,
            justifyContent: 'center',
            width: spacing.xxl,
          }}
        >
          <SymbolView
            name={meta.symbol}
            size={spacing.md}
            tintColor={meta.nodeIconTint}
          />
        </View>
        <View
          style={{
            backgroundColor: isLast
              ? 'transparent'
              : step.status === 'selesai'
                ? colors.primary
                : colors.border,
            flex: 1,
            width: spacing.hairline * 2,
          }}
        />
      </View>

      <View style={{ flex: 1, paddingBottom: isLast ? 0 : spacing.md }}>
        {canPress ? (
          <Pressable
            accessibilityHint={
              isCompletedUnit
                ? `Buka kembali ${step.title} untuk dipelajari ulang`
                : `Buka ${step.title}`
            }
            accessibilityLabel={`${step.title}, ${meta.label}`}
            accessibilityRole="button"
            onPress={onPress}
            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
          >
            {cardContent}
          </Pressable>
        ) : (
          <View
            accessibilityLabel={`${step.title}, ${meta.label}`}
            accessibilityState={step.locked ? { disabled: true } : undefined}
          >
            {cardContent}
          </View>
        )}
      </View>
    </View>
  );
}
