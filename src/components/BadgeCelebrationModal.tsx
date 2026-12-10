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

const CONFETTI_SPECS: ConfettiSpec[] = Array.from({ length: 24 }, (_, index) => {
  const isCircle = index % 4 === 0;
  const width = isCircle ? 10 : 8 + (index % 3) * 3;
  const height = isCircle ? 10 : 14 + (index % 4) * 4;
  return {
    id: index,
    leftPercent: 4 + ((index * 19) % 92),
    width,
    height,
    borderRadius: isCircle ? 5 : 3,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    delay: (index % 6) * 220,
    duration: 2400 + (index % 5) * 380,
    drift: (index % 2 === 0 ? 1 : -1) * (16 + (index % 4) * 10),
  };
});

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
  onClose,
}: {
  visible: boolean;
  badge: Badge | null;
  certificates?: CertificatePair | null;
  onClose: () => void;
}) {
  const [popScale] = useState(() => new Animated.Value(0.84));
  const screenHeight = Dimensions.get('window').height;
  const hasCertificate = Boolean(
    certificates?.module || certificates?.milestone
  );

  useEffect(() => {
    if (!visible) {
      popScale.setValue(0.84);
      return;
    }
    Animated.spring(popScale, {
      toValue: 1,
      friction: 6,
      tension: 75,
      useNativeDriver: true,
    }).start();
  }, [popScale, visible]);

  const eyebrowLabel = badge ? 'LENCANA BARU DIRAIH' : 'PENCAPAIAN BARU';
  const titleLabel = badge
    ? badge.module.title
    : certificates?.milestone?.title?.trim() ||
      certificates?.module?.title?.trim() ||
      certificates?.module?.module_title?.trim() ||
      'Sertifikat Modul';
  const description = badge
    ? hasCertificate
      ? 'Lencana dan sertifikat kelulusan modul berhasil ditambahkan ke pencapaianmu.'
      : 'Lencana penyelesaian modul berhasil ditambahkan ke koleksimu.'
    : 'Sertifikat penyelesaian modul berhasil diterbitkan untuk akunmu.';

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
          {CONFETTI_SPECS.map((spec) => (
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
            borderColor: colors.goldBorder,
            borderRadius: spacing.sheetRadius,
            borderWidth: 2,
            maxWidth: 360,
            padding: spacing.xl,
            transform: [{ scale: popScale }],
            width: '100%',
            ...shadows.floatingBar,
          }}
        >
          <View
            accessible={false}
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: spacing.md,
              position: 'relative',
            }}
          >
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.goldSoft,
                borderRadius: 58,
                height: 116,
                justifyContent: 'center',
                width: 116,
              }}
            >
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.headerDark,
                  borderColor: colors.goldRing,
                  borderRadius: 44,
                  borderWidth: 6,
                  height: 88,
                  justifyContent: 'center',
                  width: 88,
                }}
              >
                <SymbolView
                  name={
                    badge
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
                  tintColor={colors.goldBadgeBg}
                />
              </View>
            </View>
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
          </View>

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

          <AppText
            variant="heading"
            style={{
              color: colors.headerDark,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 22,
              lineHeight: 28,
              marginBottom: spacing.xs,
              textAlign: 'center',
            }}
          >
            {titleLabel}
          </AppText>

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
        </Animated.View>
      </View>
    </Modal>
  );
}
