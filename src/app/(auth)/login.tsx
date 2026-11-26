import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { colors } from '../../theme/colors';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const submit = async () => {
    setProcessing(true);
    setError(null);
    try {
      await login(email.trim(), password);
    } catch (loginError) {
      setError(
        loginError instanceof ApiError
          ? loginError.message
          : 'Terjadi kendala. Silakan coba lagi.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: 24,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Text
          style={{
            color: colors.primary,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 28,
            marginBottom: 8,
          }}
        >
          Masuk ke Sinau
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontFamily: 'PlusJakartaSans_400Regular',
            marginBottom: 24,
          }}
        >
          Gunakan email dan password akun Learner Anda.
        </Text>

        <Text style={labelStyle}>Email</Text>
        <TextInput
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="nama@email.com"
          style={inputStyle}
          value={email}
        />
        <Text style={labelStyle}>Password</Text>
        <TextInput
          accessibilityLabel="Password"
          autoCapitalize="none"
          autoComplete="password"
          onChangeText={setPassword}
          onSubmitEditing={submit}
          placeholder="Password"
          returnKeyType="done"
          secureTextEntry
          style={inputStyle}
          value={password}
        />

        {error ? (
          <Text
            accessibilityRole="alert"
            style={{
              color: colors.danger,
              fontFamily: 'PlusJakartaSans_400Regular',
              marginBottom: 12,
            }}
          >
            {error}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={processing}
          onPress={submit}
          style={{
            alignItems: 'center',
            backgroundColor: processing ? colors.textMuted : colors.primary,
            borderRadius: 10,
            justifyContent: 'center',
            minHeight: 48,
            paddingHorizontal: 20,
          }}
        >
          {processing ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={buttonTextStyle}>Masuk</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const labelStyle = {
  color: colors.text,
  fontFamily: 'PlusJakartaSans_600SemiBold' as const,
  marginBottom: 6,
};

const inputStyle = {
  borderColor: colors.border,
  borderRadius: 10,
  borderWidth: 1,
  color: colors.text,
  fontFamily: 'PlusJakartaSans_400Regular' as const,
  marginBottom: 16,
  minHeight: 48,
  paddingHorizontal: 12,
};

const buttonTextStyle = {
  color: colors.background,
  fontFamily: 'PlusJakartaSans_600SemiBold' as const,
};
