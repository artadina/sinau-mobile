import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { BASE_URL } from '../api/client';
import { colors } from '../theme/colors';

export default function Home() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'fail'>('loading');

  const check = async () => {
    setStatus('loading');
    try {
      const res = await fetch(`${BASE_URL}/up`); // rute cek kesehatan bawaan Laravel
      setStatus(res.ok ? 'ok' : 'fail');
    } catch {
      setStatus('fail');
    }
  };

  useEffect(() => {
    check();
  }, []);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        backgroundColor: colors.background,
      }}
    >
      <Text
        style={{
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 28,
          color: colors.primary,
        }}
      >
        Sinau
      </Text>
      <Text
        style={{
          fontFamily: 'PlusJakartaSans_400Regular',
          color: colors.textMuted,
          marginBottom: 24,
        }}
      >
        {BASE_URL}
      </Text>

      {status === 'loading' && <ActivityIndicator color={colors.primary} />}
      {status === 'ok' && (
        <Text
          style={{ color: colors.success, fontFamily: 'PlusJakartaSans_600SemiBold' }}
        >
          Terhubung ke server
        </Text>
      )}
      {status === 'fail' && (
        <Text
          style={{ color: colors.danger, fontFamily: 'PlusJakartaSans_600SemiBold' }}
        >
          Tidak bisa terhubung ke server
        </Text>
      )}

      <Pressable
        onPress={check}
        style={{
          marginTop: 24,
          backgroundColor: colors.primary,
          paddingVertical: 12,
          paddingHorizontal: 24,
          borderRadius: 12,
        }}
      >
        <Text style={{ color: '#fff', fontFamily: 'PlusJakartaSans_600SemiBold' }}>
          Coba lagi
        </Text>
      </Pressable>
    </View>
  );
}