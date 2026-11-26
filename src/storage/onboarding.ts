import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'sinau_onboarding_complete';

export async function hasCompletedOnboarding(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY)) === 'true';
}

export async function completeOnboarding(): Promise<void> {
  await AsyncStorage.setItem(KEY, 'true');
}
