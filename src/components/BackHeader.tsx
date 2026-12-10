import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';

type BackHeaderProps = {
  title: string;
  titleColor?: string;
  accessibilityHint?: string;
  marginBottom?: number;
};

export function BackHeader({
  title,
  titleColor = colors.text,
  accessibilityHint = 'Kembali ke layar sebelumnya',
  marginBottom = spacing.sm,
}: BackHeaderProps) {
  return (
    <View
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: spacing.md,
        marginBottom,
      }}
    >
      <Pressable
        accessibilityHint={accessibilityHint}
        accessibilityLabel="Kembali"
        accessibilityRole="button"
        onPress={() => router.back()}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: 24,
          borderWidth: spacing.hairline,
          height: spacing.tapMin,
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
          width: spacing.tapMin,
          ...shadows.card,
        })}
      >
        <SymbolView
          name={{
            ios: 'arrow.left',
            android: 'arrow_back',
            web: 'arrow_back',
          }}
          size={20}
          tintColor={colors.text}
        />
      </Pressable>
      <AppText variant="heading" style={{ color: titleColor, flex: 1 }}>
        {title}
      </AppText>
    </View>
  );
}
