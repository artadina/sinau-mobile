import { Link } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors } from '../../theme/colors';

export default function PrivacyScreen() {
  return (
    <ScreenContainer>
      <Text
        style={{
          color: colors.primary,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 26,
          marginBottom: 20,
        }}
      >
        Kebijakan privasi
      </Text>
      <Text style={paragraphStyle}>
        Sinau menggunakan informasi akun dan mencatat aktivitas belajar agar
        perkembangan Anda dapat disimpan.
      </Text>
      <Text style={paragraphStyle}>
        Nama dan isi diskusi yang Anda kirim ke forum dapat dilihat Learner
        lain dan Pengajar. Skor belajar hanya dapat dilihat oleh Anda.
      </Text>
      <Text style={paragraphStyle}>
        Anda dapat mengubah nama, nama usaha, dan password melalui profil.
        Permintaan penghapusan akun memerlukan konfirmasi password.
      </Text>
      <Link href="/consent" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'flex-start', justifyContent: 'center', minHeight: 48 }}
        >
          <Text
            style={{
              color: colors.primary,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Kembali
          </Text>
        </Pressable>
      </Link>
    </ScreenContainer>
  );
}

const paragraphStyle = {
  color: colors.text,
  fontFamily: 'PlusJakartaSans_400Regular' as const,
  lineHeight: 25,
  marginBottom: 18,
};
