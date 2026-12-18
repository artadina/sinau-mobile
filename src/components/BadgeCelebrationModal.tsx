import { useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  View,
} from 'react-native';
import { SymbolView } from 'expo-symbols';
import type { Badge } from '../api/history';
import type { CertificatePair } from '../utils/certificates';
import {
  getPostTestCelebrationTier,
  type PostTestCelebrationTier,
} from '../utils/postTestCelebration';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';
import { Button } from './Button';

type ConfettiSpec = {
  id: number;
  leftPercent: number;
  width: number;
  height: number;
  borderRadius: number;
  color: string;
  delay: number;
  duration: number;
  drift: number;
};

const CONFETTI_COLORS = [
  colors.goldBright,
  colors.goldBadgeBg,
  colors.roseBadge,
  colors.primarySoft,
  colors.successBorder,
  colors.amberProgress,
] as const;

function buildConfettiSpecs(count: number, festive: boolean): ConfettiSpec[] {
  return Array.from({ length: count }, (_, index) => {
    const isCircle = index % 4 === 0;
    const sizeBoost = festive ? 3 : 0;
    const width = (isCircle ? 10 : 8 + (index % 3) * 3) + sizeBoost;
    const height = (isCircle ? 10 : 14 + (index % 4) * 4) + sizeBoost;
    return {
      id: index,
      leftPercent: 3 + ((index * 17) % 94),
      width,
      height,
      borderRadius: isCircle ? Math.round(width / 2) : 3,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      delay: (index % (festive ? 8 : 6)) * (festive ? 150 : 220),
      duration: (festive ? 1900 : 2400) + (index % 5) * 340,
      drift: (index % 2 === 0 ? 1 : -1) * ((festive ? 22 : 16) + (index % 4) * 10),
    };
  });
}

const PASS_CONFETTI_SPECS = buildConfettiSpecs(24, false);
const EXCELLENT_CONFETTI_SPECS = buildConfettiSpecs(44, true);

function ConfettiPiece({
  spec,
  screenHeight,
  active,
}: {
  spec: ConfettiSpec;
  screenHeight: number;
  active: boolean;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) {
      progress.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: spec.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [active, progress, spec.delay, spec.duration]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-32, screenHeight + 32],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, spec.drift, -spec.drift * 0.5],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', `${spec.id % 2 === 0 ? 540 : -540}deg`],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.08, 0.85, 1],
    outputRange: [0, 1, 1, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        backgroundColor: spec.color,
        borderRadius: spec.borderRadius,
        height: spec.height,
        left: `${spec.leftPercent}%`,
        opacity,
        position: 'absolute',
        top: 0,
        transform: [{ translateY }, { translateX }, { rotate }],
        width: spec.width,
      }}
    />
  );
}

export function BadgeCelebrationModal({
  visible,
  badge,
  certificates,
  score,
  tier,
  onClose,
}: {
  visible: boolean;
  badge: Badge | null;
  certificates?: CertificatePair | null;
  score?: number | null;
  tier?: PostTestCelebrationTier;
  onClose: () => void;
}) {
  const [popScale] = useState(() => new Animated.Value(0.84));
  const [emblemPulse] = useState(() => new Animated.Value(1));
  const screenHeight = Dimensions.get('window').height;
  const hasCertificate = Boolean(
    certificates?.module || certificates?.milestone
  );
  const resolvedTier: PostTestCelebrationTier =
    tier ??
    (typeof score === 'number' ? getPostTestCelebrationTier(score) : 'pass');
  const isExcellent = resolvedTier === 'excellent';
  const confettiSpecs = isExcellent
    ? EXCELLENT_CONFETTI_SPECS
    : PASS_CONFETTI_SPECS;

  useEffect(() => {
    if (!visible) {
      popScale.setValue(0.84);
      emblemPulse.setValue(1);
      return;
    }
    Animated.spring(popScale, {
      toValue: 1,
      friction: isExcellent ? 5 : 6,
      tension: isExcellent ? 85 : 75,
      useNativeDriver: true,
    }).start();

    if (!isExcellent) return undefined;
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(emblemPulse, {
          toValue: 1.08,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(emblemPulse, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    return () => {
      pulseLoop.stop();
    };
  }, [emblemPulse, isExcellent, popScale, visible]);

  const moduleTitle = badge
    ? badge.module.title
    : certificates?.milestone?.title?.trim() ||
      certificates?.module?.title?.trim() ||
      certificates?.module?.module_title?.trim() ||
      'Sertifikat Modul';

  const eyebrowLabel = isExcellent
    ? 'EXCELLENT • NILAI ISTIMEWA'
    : badge
      ? 'LULUS POST-TEST • BADGE DIRAIH'
      : 'PENCAPAIAN BARU';

  const headlineLabel = isExcellent
    ? 'Luar Biasa! Excellent!'
    : badge
      ? 'Passed! Lulus Post-test'
      : moduleTitle;

  const description = isExcellent
    ? hasCertificate
      ? 'Nilai kamu sangat memuaskan! Lencana dan sertifikat kelulusan modul berhasil diraih.'
      : 'Nilai kamu sangat memuaskan! Lencana penyelesaian modul berhasil ditambahkan ke koleksimu.'
    : badge
      ? hasCertificate
        ? 'Kamu berhasil mencapai passing grade! Lencana dan sertifikat kelulusan modul ditambahkan ke pencapaianmu.'
        : 'Kamu berhasil mencapai passing grade dan meraih lencana penyelesaian modul.'
      : 'Sertifikat penyelesaian modul berhasil diterbitkan untuk akunmu.';

  const formattedScore =
    typeof score === 'number' && Number.isFinite(score)
      ? `${Math.round(score)}%`
      : null;

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View
        accessibilityViewIsModal
        style={{
          alignItems: 'center',
          backgroundColor: colors.scrim,
          flex: 1,
          justifyContent: 'center',
          overflow: 'hidden',
          padding: spacing.xl,
        }}
      >
        <View
          pointerEvents="none"
          style={{
            bottom: 0,
            left: 0,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        >
          {confettiSpecs.map((spec) => (
            <ConfettiPiece
              key={spec.id}
              active={visible}
              screenHeight={screenHeight}
              spec={spec}
            />
          ))}
        </View>

        <Animated.View
          style={{
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderColor: isExcellent ? colors.goldBright : colors.goldBorder,
            borderRadius: spacing.sheetRadius,
            borderWidth: isExcellent ? 2.5 : 2,
            maxWidth: 368,
            overflow: 'hidden',
            transform: [{ scale: popScale }],
            width: '100%',
            ...shadows.floatingBar,
          }}
        >
          {isExcellent ? (
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.headerDark,
                backgroundImage: colors.headerGradient,
                flexDirection: 'row',
                gap: spacing.xs,
                justifyContent: 'center',
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                width: '100%',
              }}
            >
              <SymbolView
                name={{
                  ios: 'sparkles',
                  android: 'auto_awesome',
                  web: 'auto_awesome',
                }}
                size={16}
                tintColor={colors.goldBright}
              />
              <AppText
                variant="caption"
                style={{
                  color: colors.goldBright,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 12,
                  letterSpacing: 0.9,
                  lineHeight: 16,
                  textTransform: 'uppercase',
                }}
              >
                {eyebrowLabel}
              </AppText>
              <SymbolView
                name={{
                  ios: 'sparkles',
                  android: 'auto_awesome',
                  web: 'auto_awesome',
                }}
                size={16}
                tintColor={colors.goldBright}
              />
            </View>
          ) : null}

          <View
            style={{
              alignItems: 'center',
              padding: spacing.xl,
              paddingTop: isExcellent ? spacing.lg : spacing.xl,
              width: '100%',
            }}
          >
            <Animated.View
              accessible={false}
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.md,
                position: 'relative',
                transform: [{ scale: emblemPulse }],
              }}
            >
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: isExcellent
                    ? colors.primarySoft
                    : colors.goldSoft,
                  borderColor: isExcellent ? colors.goldBorder : undefined,
                  borderRadius: isExcellent ? 66 : 58,
                  borderWidth: isExcellent ? 2 : 0,
                  height: isExcellent ? 132 : 116,
                  justifyContent: 'center',
                  width: isExcellent ? 132 : 116,
                }}
              >
                <View
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.goldSoft,
                    borderRadius: 52,
                    height: isExcellent ? 108 : 116,
                    justifyContent: 'center',
                    width: isExcellent ? 108 : 116,
                  }}
                >
                  <View
                    style={{
                      alignItems: 'center',
                      backgroundColor: colors.headerDark,
                      borderColor: isExcellent
                        ? colors.goldBright
                        : colors.goldRing,
                      borderRadius: 44,
                      borderWidth: 6,
                      height: 88,
                      justifyContent: 'center',
                      width: 88,
                    }}
                  >
                    <SymbolView
                      name={
                        isExcellent
                          ? {
                              ios: 'trophy.fill',
                              android: 'emoji_events',
                              web: 'emoji_events',
                            }
                          : badge
                            ? {
                                ios: 'rosette',
                                android: 'workspace_premium',
                                web: 'workspace_premium',
                              }
                            : {
                                ios: 'doc.text.fill',
                                android: 'verified',
                                web: 'verified',
                              }
                      }
                      size={38}
                      tintColor={
                        isExcellent ? colors.goldBright : colors.goldBadgeBg
                      }
                    />
                  </View>
                </View>
              </View>
              {isExcellent ? (
                <>
                  <View
                    style={{
                      left: 2,
                      position: 'absolute',
                      top: 6,
                    }}
                  >
                    <SymbolView
                      name={{
                        ios: 'star.fill',
                        android: 'star',
                        web: 'star',
                      }}
                      size={18}
                      tintColor={colors.goldBright}
                    />
                  </View>
                  <View
                    style={{
                      bottom: 10,
                      position: 'absolute',
                      right: 0,
                    }}
                  >
                    <SymbolView
                      name={{
                        ios: 'star.fill',
                        android: 'star',
                        web: 'star',
                      }}
                      size={16}
                      tintColor={colors.roseBadge}
                    />
                  </View>
                </>
              ) : (
                <>
                  <View
                    style={{
                      backgroundColor: colors.goldBright,
                      borderRadius: 5,
                      height: 10,
                      left: 6,
                      position: 'absolute',
                      top: 10,
                      width: 10,
                    }}
                  />
                  <View
                    style={{
                      backgroundColor: colors.roseBadge,
                      borderRadius: 4,
                      bottom: 12,
                      height: 8,
                      position: 'absolute',
                      right: 4,
                      width: 8,
                    }}
                  />
                </>
              )}
            </Animated.View>

            {!isExcellent ? (
              <View
                style={{
                  backgroundColor: colors.goldBadgeBg,
                  borderRadius: spacing.pillRadius,
                  marginBottom: spacing.sm,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 5,
                }}
              >
                <AppText
                  variant="caption"
                  style={{
                    color: colors.headerDark,
                    fontFamily: 'PlusJakartaSans_700Bold',
                    fontSize: 12,
                    letterSpacing: 0.7,
                    lineHeight: 16,
                    textTransform: 'uppercase',
                  }}
                >
                  {eyebrowLabel}
                </AppText>
              </View>
            ) : null}

            <AppText
              variant="heading"
              style={{
                color: colors.headerDark,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: isExcellent ? 24 : 22,
                lineHeight: isExcellent ? 30 : 28,
                marginBottom: spacing.xxs,
                textAlign: 'center',
              }}
            >
              {headlineLabel}
            </AppText>

            {badge || isExcellent ? (
              <AppText
                variant="bodyStrong"
                style={{
                  color: colors.primary,
                  marginBottom: spacing.xs,
                  textAlign: 'center',
                }}
              >
                Lencana: {moduleTitle}
              </AppText>
            ) : null}

            {formattedScore ? (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: isExcellent
                    ? colors.goldSoft
                    : colors.successSoft,
                  borderColor: isExcellent
                    ? colors.gold
                    : colors.successBorder,
                  borderRadius: spacing.pillRadius,
                  borderWidth: spacing.hairline,
                  flexDirection: 'row',
                  gap: spacing.xxs,
                  marginBottom: spacing.sm,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xxs,
                }}
              >
                <SymbolView
                  name={
                    isExcellent
                      ? {
                          ios: 'star.circle.fill',
                          android: 'stars',
                          web: 'stars',
                        }
                      : {
                          ios: 'checkmark.circle.fill',
                          android: 'check_circle',
                          web: 'check_circle',
                        }
                  }
                  size={15}
                  tintColor={isExcellent ? colors.headerDark : colors.success}
                />
                <AppText
                  variant="caption"
                  style={{
                    color: isExcellent ? colors.headerDark : colors.success,
                    fontFamily: 'PlusJakartaSans_700Bold',
                    fontSize: 13,
                    lineHeight: 18,
                  }}
                >
                  Skor Post-test: {formattedScore}
                </AppText>
              </View>
            ) : null}

            <AppText
              variant="body"
              style={{
                color: colors.textMuted,
                marginBottom: spacing.lg,
                textAlign: 'center',
              }}
            >
              {description}
            </AppText>

            <View style={{ width: '100%' }}>
              <Button
                title="Lihat hasil"
                onPress={onClose}
                style={{ marginBottom: 0 }}
              />
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
