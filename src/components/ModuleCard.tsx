import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { BASE_URL } from '../api/client';
import type { ModuleSummary } from '../api/learning';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import { formatDuration } from '../utils/formatDuration';
import { getModuleLearningState } from '../utils/moduleFilter';
import {
  clampProgressPercentage,
  formatModuleCreatorName,
  formatModuleLearnerCount,
} from '../utils/moduleProgress';
import { AppText } from './AppText';
import { ProgressBar } from './ProgressBar';

function coverUri(cover: string) {
  if (cover.startsWith('http://') || cover.startsWith('https://')) {
    return cover;
  }
  return `${BASE_URL.replace(/\/$/, '')}/${cover.replace(/^\/+/, '')}`;
}

export function ModuleCard({ module }: { module: ModuleSummary }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const progressValue = clampProgressPercentage(module.progress_percentage);
  const learningState = getModuleLearningState(module);
  const isInProgress = learningState === 'in_progress';
  const isCompleted = learningState === 'completed';

  const cardBackground = isInProgress
    ? colors.headerDark
    : isCompleted
      ? colors.primarySoft
      : colors.surface;
  const cardBorder = isInProgress
    ? colors.headerDark
    : isCompleted
      ? colors.primaryBorder
      : colors.border;
  const titleColor = isInProgress ? colors.surface : colors.text;
  const mutedColor = isInProgress ? colors.primaryMutedText : colors.textMuted;
  const progressFillColor = isInProgress ? colors.gold : colors.primary;
  const progressTrackColor = isInProgress
    ? colors.trackOnDark
    : isCompleted
      ? colors.primaryBorder
      : colors.border;
  const arrowBgColor = isInProgress
    ? colors.surface
    : isCompleted
      ? colors.headerDark
      : colors.primarySoft;
  const arrowTintColor = isInProgress
    ? colors.headerDark
    : isCompleted
      ? colors.surface
      : colors.primary;

  const progressLabel =
    module.progress?.position_label?.trim() ||
    (isCompleted
      ? `${module.active_unit_count} unit tuntas`
      : `${module.active_unit_count} unit`);
  const learnerCountLabel = formatModuleLearnerCount(module.learner_count);
  const creatorLabel = formatModuleCreatorName(module.creator_name);

  return (
    <Pressable
      accessibilityHint="Buka detail modul"
      accessibilityLabel={[
        module.title,
        creatorLabel,
        `progres ${progressValue}%`,
        progressLabel,
        learnerCountLabel,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityRole="button"
      style={({ pressed }) => ({
        marginBottom: spacing.md,
        opacity: pressed ? 0.9 : 1,
      })}
      onPress={() =>
        router.push({
          pathname: '/modules/[moduleId]',
          params: { moduleId: String(module.id) },
        })
      }
    >
      <View
        style={{
          backgroundColor: cardBackground,
          borderColor: cardBorder,
          borderRadius: spacing.cardRadius,
          borderWidth: spacing.hairline,
          padding: spacing.lg,
          ...shadows.card,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: spacing.md,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              flex: 1,
              flexDirection: 'row',
              gap: spacing.sm,
            }}
          >
            {module.cover && !coverFailed ? (
              <Image
                accessibilityLabel={`Sampul ${module.title}`}
                contentFit="cover"
                source={coverUri(module.cover)}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: spacing.inputRadius,
                  height: 44,
                  width: 44,
                }}
                onError={() => setCoverFailed(true)}
              />
            ) : (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: isInProgress
                    ? colors.surface
                    : isCompleted
                      ? colors.surface
                      : colors.primarySoft,
                  borderRadius: spacing.inputRadius,
                  height: 44,
                  justifyContent: 'center',
                  width: 44,
                }}
              >
                <SymbolView
                  name={{
                    ios: 'book.closed.fill',
                    android: 'menu_book',
                    web: 'menu_book',
                  }}
                  size={22}
                  tintColor={colors.primary}
                />
              </View>
            )}
            <View style={{ flex: 1, flexShrink: 1 }}>
              <AppText
                variant="caption"
                style={{
                  color: mutedColor,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                {module.active_unit_count} unit ·{' '}
                {formatDuration(module.estimated_duration)}
              </AppText>
              {creatorLabel ? (
                <View
                  style={{
                    alignItems: 'center',
                    flexDirection: 'row',
                    gap: 4,
                    marginTop: 2,
                  }}
                >
                  <SymbolView
                    name={{
                      ios: 'person.fill',
                      android: 'person',
                      web: 'person',
                    }}
                    size={13}
                    tintColor={mutedColor}
                  />
                  <AppText
                    numberOfLines={1}
                    variant="caption"
                    style={{
                      color: mutedColor,
                      flexShrink: 1,
                      fontSize: 12,
                      lineHeight: 16,
                    }}
                  >
                    {creatorLabel}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>
          {isCompleted ? (
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.surface,
                borderColor: colors.primaryBorder,
                borderRadius: 999,
                borderWidth: spacing.hairline,
                flexDirection: 'row',
                gap: spacing.xxs,
                marginLeft: spacing.xs,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xxs,
              }}
            >
              <SymbolView
                name={{
                  ios: 'checkmark',
                  android: 'check',
                  web: 'check',
                }}
                size={14}
                tintColor={colors.primary}
              />
              <AppText
                variant="caption"
                style={{
                  color: colors.primary,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 12,
                  lineHeight: 16,
                }}
              >
                Selesai
              </AppText>
            </View>
          ) : null}
        </View>

        <AppText
          variant="heading"
          style={{ color: titleColor, marginBottom: spacing.xxs }}
        >
          {module.title}
        </AppText>
        <AppText
          numberOfLines={2}
          variant="caption"
          style={{ color: mutedColor, marginBottom: spacing.md }}
        >
          {module.description}
        </AppText>

        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: spacing.xs,
          }}
        >
          <AppText
            variant="caption"
            style={{
              color: mutedColor,
              flex: 1,
              fontSize: 13,
              lineHeight: 18,
              marginRight: spacing.xs,
            }}
          >
            {progressLabel}
          </AppText>
          <AppText
            variant="caption"
            style={{
              color: titleColor,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            {progressValue}%
          </AppText>
        </View>
        <ProgressBar
          fillColor={progressFillColor}
          label={`Progres modul ${progressValue}%`}
          progress={progressValue}
          trackColor={progressTrackColor}
        />

        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
            justifyContent: learnerCountLabel ? 'space-between' : 'flex-end',
            marginTop: spacing.md,
          }}
        >
          {learnerCountLabel ? (
            <View
              style={{
                alignItems: 'center',
                backgroundColor: isInProgress
                  ? colors.glassFillLight
                  : isCompleted
                    ? colors.surface
                    : colors.primarySoft,
                borderColor: isInProgress
                  ? colors.glassBorderLight
                  : colors.primaryBorder,
                borderRadius: spacing.pillRadius,
                borderWidth: spacing.hairline,
                flexDirection: 'row',
                flexShrink: 1,
                gap: spacing.xxs,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xxs + 2,
              }}
            >
              <SymbolView
                name={{
                  ios: 'person.2.fill',
                  android: 'group',
                  web: 'group',
                }}
                size={14}
                tintColor={isInProgress ? colors.goldBadgeBg : colors.primary}
              />
              <AppText
                numberOfLines={1}
                variant="caption"
                style={{
                  color: isInProgress ? colors.surface : colors.primary,
                  flexShrink: 1,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  fontSize: 12,
                  lineHeight: 16,
                }}
              >
                {learnerCountLabel}
              </AppText>
            </View>
          ) : null}
          <View
            style={{
              alignItems: 'center',
              backgroundColor: arrowBgColor,
              borderRadius: 20,
              height: 40,
              justifyContent: 'center',
              width: 40,
            }}
          >
            <SymbolView
              name={{
                ios: 'arrow.right',
                android: 'arrow_forward',
                web: 'arrow_forward',
              }}
              size={18}
              tintColor={arrowTintColor}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
}
