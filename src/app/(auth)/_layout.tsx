import { Stack } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';

export default function AuthLayout() {
  const { status } = useAuth();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={status === 'tamu'}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'perlu_consent'}>
        <Stack.Screen name="consent" />
      </Stack.Protected>
      <Stack.Screen name="privacy" />
    </Stack>
  );
}
