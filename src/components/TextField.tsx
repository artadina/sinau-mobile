import { useState } from 'react';
import {
  Pressable,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { AppText } from './AppText';

type TextFieldProps = Omit<TextInputProps, 'secureTextEntry'> & {
  label: string;
  hint?: string;
  error?: string;
  secureTextEntry?: boolean;
};

export function TextField({
  label,
  hint,
  error,
  secureTextEntry = false,
  ...inputProps
}: TextFieldProps) {
  const [passwordVisible, setPasswordVisible] = useState(false);

  return (
    <View style={{ marginBottom: spacing.md }}>
      <AppText
        variant="bodyStrong"
        style={{ marginBottom: spacing.xxs }}
      >
        {label}
      </AppText>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderColor: error ? colors.danger : colors.border,
          borderRadius: spacing.inputRadius,
          borderWidth: 1,
          flexDirection: 'row',
          minHeight: spacing.tapMin,
          paddingLeft: spacing.sm,
          paddingRight: secureTextEntry ? spacing.xs : spacing.sm,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          {...inputProps}
          allowFontScaling
          maxFontSizeMultiplier={1.3}
          secureTextEntry={secureTextEntry && !passwordVisible}
          style={{
            color: colors.text,
            flex: 1,
            fontFamily: typography.body.fontFamily,
            fontSize: typography.body.fontSize,
            lineHeight: typography.body.lineHeight,
            minHeight: spacing.tapMin,
            paddingVertical: spacing.xs,
          }}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityLabel={
              passwordVisible ? 'Sembunyikan password' : 'Lihat password'
            }
            accessibilityRole="button"
            accessibilityState={{ selected: passwordVisible }}
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: spacing.tapMin,
              minWidth: spacing.tapMin,
            }}
          >
            <View
              style={{
                alignItems: 'center',
                borderColor: colors.textMuted,
                borderRadius: spacing.xs,
                borderWidth: 1.5,
                height: spacing.eyeHeight,
                justifyContent: 'center',
                width: spacing.eyeWidth,
              }}
            >
              <View
                style={{
                  backgroundColor: colors.textMuted,
                  borderRadius: spacing.eyeDotSize,
                  height: spacing.eyeDotSize,
                  width: spacing.eyeDotSize,
                }}
              />
              {passwordVisible ? (
                <View
                  style={{
                    backgroundColor: colors.textMuted,
                    height: 1.5,
                    position: 'absolute',
                    transform: [{ rotate: '-35deg' }],
                    width: spacing.eyeWidth + spacing.xxs,
                  }}
                />
              ) : null}
            </View>
          </Pressable>
        ) : null}
      </View>
      {error || hint ? (
        <AppText
          accessibilityRole={error ? 'alert' : undefined}
          variant="caption"
          style={{
            color: error ? colors.danger : colors.textMuted,
            marginTop: spacing.xxs,
          }}
        >
          {error ?? hint}
        </AppText>
      ) : null}
    </View>
  );
}
