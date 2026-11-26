import { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors } from '../theme/colors';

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
    <View style={{ marginBottom: 16 }}>
      <Text
        style={{
          color: colors.text,
          fontFamily: 'PlusJakartaSans_600SemiBold',
          fontSize: 14,
          marginBottom: 7,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          alignItems: 'center',
          borderColor: error ? colors.danger : colors.border,
          borderRadius: 12,
          borderWidth: 1,
          flexDirection: 'row',
          minHeight: 52,
          paddingLeft: 14,
          paddingRight: secureTextEntry ? 8 : 14,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          {...inputProps}
          secureTextEntry={secureTextEntry && !passwordVisible}
          style={{
            color: colors.text,
            flex: 1,
            fontFamily: 'PlusJakartaSans_400Regular',
            fontSize: 15,
            minHeight: 50,
            paddingVertical: 10,
          }}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityLabel={
              passwordVisible ? 'Sembunyikan password' : 'Lihat password'
            }
            accessibilityRole="button"
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 44,
              minWidth: 44,
            }}
          >
            <View
              style={{
                alignItems: 'center',
                borderColor: colors.textMuted,
                borderRadius: 12,
                borderWidth: 1.5,
                height: 14,
                justifyContent: 'center',
                width: 21,
              }}
            >
              <View
                style={{
                  backgroundColor: colors.textMuted,
                  borderRadius: 4,
                  height: 6,
                  width: 6,
                }}
              />
              {passwordVisible ? (
                <View
                  style={{
                    backgroundColor: colors.textMuted,
                    height: 1.5,
                    position: 'absolute',
                    transform: [{ rotate: '-35deg' }],
                    width: 24,
                  }}
                />
              ) : null}
            </View>
          </Pressable>
        ) : null}
      </View>
      {error || hint ? (
        <Text
          accessibilityRole={error ? 'alert' : undefined}
          style={{
            color: error ? colors.danger : colors.textMuted,
            fontFamily: 'PlusJakartaSans_400Regular',
            fontSize: 12,
            lineHeight: 18,
            marginTop: 5,
          }}
        >
          {error ?? hint}
        </Text>
      ) : null}
    </View>
  );
}
