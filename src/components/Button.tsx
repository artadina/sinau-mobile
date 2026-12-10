import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme/colors';
import { AppText } from './AppText';
import { spacing } from '../theme/spacing';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  style?: StyleProp<ViewStyle>;
};

export function Button({
  title,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const backgroundColor = isDisabled
    ? colors.disabled
    : variant === 'danger'
      ? colors.danger
      : variant === 'secondary'
        ? colors.primarySoft
        : variant === 'text'
          ? 'transparent'
          : colors.primary;
  const textColor = isDisabled
    ? colors.textMuted
    : variant === 'secondary' || variant === 'text'
      ? colors.primary
      : colors.surface;
  const borderWidth = variant === 'secondary' ? 1.5 : 0;
  const borderColor =
    variant === 'secondary'
      ? isDisabled
        ? colors.border
        : colors.primary
      : 'transparent';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      {...props}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          backgroundColor,
          borderColor,
          borderRadius: spacing.buttonRadius,
          borderWidth,
          justifyContent: 'center',
          minHeight: spacing.buttonHeight,
          marginBottom: spacing.sm,
          opacity: pressed && !isDisabled ? 0.88 : 1,
          paddingHorizontal: spacing.lg,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <AppText
          variant="button"
          style={{
            color: textColor,
            textAlign: 'center',
          }}
        >
          {title}
        </AppText>
      )}
    </Pressable>
  );
}
