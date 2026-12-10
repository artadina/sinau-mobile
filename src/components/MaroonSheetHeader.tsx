import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, type PropsWithChildren, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';

export type MaroonHeaderBannerProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  showCapIllustration?: boolean;
  showTrophyIllustration?: boolean;
  headerFooter?: ReactNode;
};

type MaroonSheetHeaderProps = PropsWithChildren<MaroonHeaderBannerProps>;

function GraduationCapIllustration() {
  return (
    <View
      accessible={false}
      style={{
        alignItems: 'center',
        height: 68,
        justifyContent: 'center',
        width: 84,
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 4,
          height: 6,
          left: 6,
          position: 'absolute',
          top: 6,
          transform: [{ rotate: '45deg' }],
          width: 6,
        }}
      />
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 3,
          height: 4,
          left: 22,
          opacity: 0.85,
          position: 'absolute',
          top: 4,
          width: 4,
        }}
      />
      <View
        style={{
          backgroundColor: colors.goldBright,
          borderRadius: 3,
          height: 5,
          position: 'absolute',
          right: 12,
          top: 2,
          transform: [{ rotate: '45deg' }],
          width: 5,
        }}
      />
      <View
        style={{
          backgroundColor: colors.roseAccent,
          borderBottomLeftRadius: 10,
          borderBottomRightRadius: 10,
          bottom: 10,
          height: 18,
          position: 'absolute',
          width: 34,
        }}
      />
      <View
        style={{
          backgroundColor: colors.gold,
          borderRadius: 4,
          height: 34,
          marginTop: -6,
          transform: [{ rotate: '45deg' }, { scaleX: 1.25 }],
          width: 34,
        }}
      />
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 2,
          height: 24,
          position: 'absolute',
          right: 11,
          top: 26,
          width: 2.5,
        }}
      />
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 4,
          height: 7,
          position: 'absolute',
          right: 9,
          top: 48,
          width: 7,
        }}
      />
    </View>
  );
}

function TrophyIllustration() {
  return (
    <View
      accessible={false}
      style={{
        alignItems: 'center',
        height: 74,
        justifyContent: 'center',
        width: 84,
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 4,
          height: 6,
          left: 10,
          position: 'absolute',
          top: 4,
          transform: [{ rotate: '45deg' }],
          width: 6,
        }}
      />
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 3,
          height: 4,
          opacity: 0.85,
          position: 'absolute',
          right: 18,
          top: 6,
          width: 4,
        }}
      />
      <View
        style={{
          backgroundColor: colors.goldBright,
          borderRadius: 3,
          height: 5,
          position: 'absolute',
          right: 6,
          top: 18,
          transform: [{ rotate: '45deg' }],
          width: 5,
        }}
      />
      <View
        style={{
          borderColor: colors.surface,
          borderRadius: 12,
          borderWidth: 3.5,
          height: 22,
          left: 12,
          position: 'absolute',
          top: 20,
          width: 18,
        }}
      />
      <View
        style={{
          borderColor: colors.surface,
          borderRadius: 12,
          borderWidth: 3.5,
          height: 22,
          position: 'absolute',
          right: 12,
          top: 20,
          width: 18,
        }}
      />
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.goldBadgeBg,
          borderBottomLeftRadius: 18,
          borderBottomRightRadius: 18,
          borderTopLeftRadius: 6,
          borderTopRightRadius: 6,
          height: 34,
          justifyContent: 'center',
          marginTop: -6,
          width: 38,
        }}
      >
        <SymbolView
          name={{ ios: 'star.fill', android: 'star', web: 'star' }}
          size={16}
          tintColor={colors.primary}
        />
      </View>
      <View
        style={{
          backgroundColor: colors.gold,
          height: 10,
          width: 8,
        }}
      />
      <View
        style={{
          backgroundColor: colors.goldBadgeBg,
          borderRadius: 4,
          height: 7,
          width: 28,
        }}
      />
    </View>
  );
}

export function MaroonHeaderBanner({
  eyebrow,
  title,
  subtitle,
  onBack,
  showCapIllustration = false,
  showTrophyIllustration = false,
  headerFooter,
}: MaroonHeaderBannerProps) {
  return (
    <View
      style={{
        overflow: 'hidden',
        paddingBottom: spacing.lg,
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.sm,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          backgroundColor: colors.glassFillSubtle,
          borderRadius: 90,
          height: 140,
          position: 'absolute',
          right: -32,
          top: -36,
          width: 140,
        }}
      />
      {onBack ? (
        <Pressable
          accessibilityHint="Kembali ke layar sebelumnya"
          accessibilityLabel="Kembali"
          accessibilityRole="button"
          onPress={onBack}
          style={({ pressed }) => ({
            alignItems: 'center',
            alignSelf: 'flex-start',
            backgroundColor: colors.glassFillStrong,
            borderRadius: 22,
            height: 44,
            justifyContent: 'center',
            marginBottom: spacing.sm,
            opacity: pressed ? 0.8 : 1,
            width: 44,
          })}
        >
          <SymbolView
            name={{
              ios: 'arrow.left',
              android: 'arrow_back',
              web: 'arrow_back',
            }}
            size={20}
            tintColor={colors.surface}
          />
        </Pressable>
      ) : null}
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flex: 1 }}>
          {eyebrow ? (
            <AppText
              variant="caption"
              style={{
                color: colors.primaryMutedText,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 12,
                letterSpacing: 0.8,
                lineHeight: 16,
                marginBottom: spacing.xxs,
                textTransform: 'uppercase',
              }}
            >
              {eyebrow}
            </AppText>
          ) : null}
          <AppText
            variant="title"
            style={{
              color: colors.surface,
            }}
          >
            {title}
          </AppText>
          {subtitle ? (
            <AppText
              variant="caption"
              style={{
                color: colors.primarySoft,
                marginTop: spacing.xxs,
              }}
            >
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {showCapIllustration ? <GraduationCapIllustration /> : null}
        {showTrophyIllustration ? <TrophyIllustration /> : null}
      </View>
      {headerFooter ? (
        <View style={{ marginTop: spacing.sm }}>{headerFooter}</View>
      ) : null}
    </View>
  );
}

export function MaroonSheetHeader({
  children,
  ...bannerProps
}: MaroonSheetHeaderProps) {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
    }, [])
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: colors.headerDark,
        backgroundImage: colors.headerGradient,
        flex: 1,
      }}
    >
      <MaroonHeaderBanner {...bannerProps} />
      <View
        style={{
          backgroundColor: colors.screenBackground,
          backgroundImage: colors.screenGradient,
          borderTopLeftRadius: spacing.sheetRadius,
          borderTopRightRadius: spacing.sheetRadius,
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
