import type { PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { shadows } from '../theme/shadows';

type CardProps = PropsWithChildren<{
  tone?: 'default' | 'danger';
  style?: StyleProp<ViewStyle>;
}>;

export function Card({ children, tone = 'default', style }: CardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.card,
          borderColor: tone === 'danger' ? colors.danger : colors.border,
          borderRadius: spacing.cardRadius,
          borderWidth: spacing.hairline,
          marginBottom: spacing.md,
          padding: spacing.md,
          ...shadows.card,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
