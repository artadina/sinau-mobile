import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
} from 'react-native';
import { colors } from '../theme/colors';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
};

export function Button({
  title,
  loading = false,
  disabled = false,
  variant = 'primary',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const backgroundColor =
    variant === 'danger'
      ? colors.danger
      : variant === 'secondary'
        ? colors.primarySoft
        : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      {...props}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: isDisabled ? colors.textMuted : backgroundColor,
        borderRadius: 12,
        justifyContent: 'center',
        minHeight: 52,
        marginBottom: 12,
        opacity: pressed && !isDisabled ? 0.88 : 1,
        paddingHorizontal: 20,
      })}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'secondary' ? colors.primary : colors.background}
        />
      ) : (
        <Text
          style={{
            color: variant === 'secondary' ? colors.primary : colors.background,
            fontFamily: 'PlusJakartaSans_600SemiBold',
            fontSize: 15,
          }}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}
