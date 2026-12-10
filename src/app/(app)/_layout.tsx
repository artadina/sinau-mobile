import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="account" />
      <Stack.Screen name="modules/[moduleId]" />
      <Stack.Screen name="certificates/[certificateId]" />
      <Stack.Screen name="units/[unitId]" />
      <Stack.Screen
        name="units/[unitId]/quiz"
        options={{ gestureEnabled: false }}
      />
    </Stack>
  );
}
