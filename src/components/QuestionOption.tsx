import { Pressable, View } from 'react-native';
import { AppText } from './AppText';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type QuestionOptionProps = {
  letter: string;
  label: string;
  selected: boolean;
  multiSelect: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function QuestionOption({
  letter,
  label,
  selected,
  multiSelect,
  disabled = false,
  onPress,
}: QuestionOptionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pilihan ${letter}: ${label}${selected ? ', dipilih' : ''}`}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: selected ? colors.primarySoft : colors.surface,
        borderColor: selected ? colors.primary : colors.border,
        borderRadius: spacing.cardRadius,
        borderWidth: spacing.hairline,
        flexDirection: 'row',
        marginBottom: spacing.sm,
        minHeight: spacing.buttonHeight,
        opacity: pressed && !disabled ? 0.88 : disabled ? 0.65 : 1,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      })}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: selected ? colors.primary : colors.background,
          borderRadius: spacing.cardRadius,
          height: spacing.xxl,
          justifyContent: 'center',
          marginRight: spacing.md,
          width: spacing.xxl,
        }}
      >
        <AppText
          variant="bodyStrong"
          style={{ color: selected ? colors.surface : colors.text }}
        >
          {letter}
        </AppText>
      </View>
      <AppText variant="body" style={{ flex: 1 }}>
        {label}
      </AppText>
      {selected ? (
        <AppText
          accessibilityLabel="Dipilih"
          variant="bodyStrong"
          style={{ color: colors.primary, marginLeft: spacing.xs }}
        >
          ✓ Dipilih
        </AppText>
      ) : null}
      {multiSelect && !selected ? (
        <AppText variant="caption" style={{ marginLeft: spacing.xs }}>
          Pilih
        </AppText>
      ) : null}
    </Pressable>
  );
}
