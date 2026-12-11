import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { AppText } from './AppText';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { htmlToPlainText } from '../utils/htmlText';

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
  const cleanLabel = htmlToPlainText(label);

  if (multiSelect) {
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={`Pilihan ${letter}: ${cleanLabel}${selected ? ', dicentang' : ''}`}
        accessibilityState={{ checked: selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({
          alignItems: 'center',
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderRadius: spacing.inputRadius,
          borderWidth: selected ? 1.5 : spacing.hairline,
          flexDirection: 'row',
          marginBottom: spacing.sm,
          minHeight: spacing.buttonHeight,
          opacity: pressed && !disabled ? 0.88 : disabled ? 0.65 : 1,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
        })}
      >
        <View
          accessible={false}
          style={{
            alignItems: 'center',
            backgroundColor: selected ? colors.primary : colors.surface,
            borderColor: selected ? colors.primary : colors.textMuted,
            borderRadius: 7,
            borderWidth: 2,
            height: spacing.checkboxSize + 2,
            justifyContent: 'center',
            marginRight: spacing.md,
            width: spacing.checkboxSize + 2,
          }}
        >
          {selected ? (
            <SymbolView
              name={{
                ios: 'checkmark',
                android: 'check',
                web: 'check',
              }}
              size={16}
              tintColor={colors.surface}
            />
          ) : null}
        </View>
        <AppText variant="body" style={{ flex: 1 }}>
          <AppText
            variant="bodyStrong"
            style={{ color: selected ? colors.primary : colors.textMuted }}
          >
            {letter}.{' '}
          </AppText>
          {cleanLabel}
        </AppText>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`Pilihan ${letter}: ${cleanLabel}${selected ? ', dipilih' : ''}`}
      accessibilityState={{ checked: selected, disabled, selected }}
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
        {cleanLabel}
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
    </Pressable>
  );
}
