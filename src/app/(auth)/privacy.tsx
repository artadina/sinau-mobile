import { Link } from 'expo-router';
import { Pressable } from 'react-native';
import { AppText } from '../../components/AppText';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

export default function PrivacyScreen() {
  return (
    <ScreenContainer>
      <AppText
        variant="title"
        style={{ color: colors.primary, marginBottom: spacing.lg }}
      >
        Kebijakan privasi
      </AppText>
      <AppText variant="body" style={paragraphStyle}>
        Sinau menggunakan informasi akun dan mencatat aktivitas belajar agar
        perkembangan Anda dapat disimpan.
      </AppText>
      <AppText variant="body" style={paragraphStyle}>
        Nama dan isi diskusi yang Anda kirim ke forum dapat dilihat Learner
        lain dan Pengajar. Skor belajar hanya dapat dilihat oleh Anda.
      </AppText>
      <AppText variant="body" style={paragraphStyle}>
        Anda dapat mengubah nama, nama usaha, dan password melalui profil.
        Permintaan penghapusan akun memerlukan konfirmasi password.
      </AppText>
      <Link href="/consent" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'flex-start', justifyContent: 'center', minHeight: spacing.tapMin }}
        >
          <AppText variant="bodyStrong" style={{ color: colors.primary }}>
            Kembali
          </AppText>
        </Pressable>
      </Link>
    </ScreenContainer>
  );
}

const paragraphStyle = {
  color: colors.text,
  marginBottom: spacing.md,
};
