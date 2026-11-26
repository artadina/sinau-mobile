import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
} from 'react-native';
import { colors } from '../theme/colors';
import { AppText } from './AppText';
import { spacing } from '../theme/spacing';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
};

export function Button({
  title,
  loading = false,
  disabled = false,
  variant = 'primary',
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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      {...props}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor,
        borderRadius: spacing.buttonRadius,
        justifyContent: 'center',
        minHeight: spacing.buttonHeight,
        marginBottom: spacing.sm,
        opacity: pressed && !isDisabled ? 0.88 : 1,
        paddingHorizontal: spacing.lg,
      })}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <AppText
          variant="button"
          style={{
            color: textColor,
          }}
        >
          {title}
        </AppText>
      )}
    </Pressable>
  );
}
