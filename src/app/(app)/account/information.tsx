import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { SymbolView } from 'expo-symbols';
import { ApiError } from '../../../api/client';
import { useAuth } from '../../../auth/AuthProvider';
import { AppText } from '../../../components/AppText';
import { BackHeader } from '../../../components/BackHeader';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

function getInitial(name?: string | null) {
  const trimmed = name?.trim();
  if (!trimmed) return 'S';
  return trimmed.charAt(0).toUpperCase();
}

export default function AccountInformationScreen() {
  const {
    user,
    profilePhotoUri,
    updateProfile,
    updateProfilePhoto,
    removeProfilePhoto,
  } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [businessName, setBusinessName] = useState(user?.business_name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);

  const pickPhotoFromGallery = async () => {
    if (photoBusy) return;
    setPhotoError(null);
    setPhotoMessage(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setPhotoError('Izin akses galeri diperlukan untuk memilih foto profil.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      setPhotoBusy(true);
      await updateProfilePhoto(result.assets[0].uri);
      setPhotoLoadFailed(false);
      setPhotoMessage('Foto profil berhasil diperbarui.');
    } catch {
      setPhotoError('Belum berhasil memilih foto profil. Silakan coba lagi.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const takePhotoWithCamera = async () => {
    if (photoBusy) return;
    setPhotoError(null);
    setPhotoMessage(null);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setPhotoError('Izin akses kamera diperlukan untuk mengambil foto profil.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      setPhotoBusy(true);
      await updateProfilePhoto(result.assets[0].uri);
      setPhotoLoadFailed(false);
      setPhotoMessage('Foto profil berhasil diperbarui.');
    } catch {
      setPhotoError('Belum berhasil mengambil foto dari kamera. Silakan coba lagi.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (photoBusy) return;
    setPhotoBusy(true);
    setPhotoError(null);
    setPhotoMessage(null);
    try {
      await removeProfilePhoto();
      setPhotoLoadFailed(false);
      setPhotoMessage('Foto profil dihapus.');
    } catch {
      setPhotoError('Belum berhasil menghapus foto profil. Silakan coba lagi.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const saveProfile = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSaved(false);
    try {
      // FR-L05, AB-16: email tidak dapat diubah melalui endpoint profil.
      await updateProfile(name.trim(), businessName.trim());
      setSaved(true);
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(app)/(tabs)/profile');
      }
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 422) {
        setFieldErrors(saveError.fieldErrors ?? {});
      } else {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'Profil belum berhasil disimpan. Silakan coba lagi.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const hasVisiblePhoto = Boolean(profilePhotoUri) && !photoLoadFailed;

  return (
    <ScreenContainer contentContainerStyle={{ paddingTop: spacing.md }}>
      <BackHeader
        accessibilityHint="Kembali ke layar profil"
        title="Edit Profile"
        titleColor={colors.primary}
      />
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.lg }}
      >
        Perbarui foto profil dan informasi akun Anda.
      </AppText>

      <Card style={{ alignItems: 'center' }}>
        <Pressable
          accessibilityHint="Pilih foto profil dari galeri"
          accessibilityLabel="Unggah foto profil"
          accessibilityRole="button"
          disabled={photoBusy}
          onPress={() => void pickPhotoFromGallery()}
          style={({ pressed }) => ({
            marginBottom: spacing.md,
            opacity: pressed ? 0.88 : 1,
            position: 'relative',
          })}
        >
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.headerLight,
              borderColor: colors.primary,
              borderRadius: 48,
              borderWidth: 3,
              height: 96,
              justifyContent: 'center',
              overflow: 'hidden',
              width: 96,
            }}
          >
            {hasVisiblePhoto && profilePhotoUri ? (
              <Image
                accessibilityLabel="Foto profil Anda"
                contentFit="cover"
                onError={() => setPhotoLoadFailed(true)}
                source={{ uri: profilePhotoUri }}
                style={{ height: 96, width: 96 }}
              />
            ) : (
              <AppText
                variant="title"
                style={{
                  color: colors.surface,
                  fontSize: 36,
                  lineHeight: 42,
                }}
              >
                {getInitial(name || user?.name)}
              </AppText>
            )}
          </View>
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.goldBadgeBg,
              borderColor: colors.surface,
              borderRadius: 16,
              borderWidth: 2.5,
              bottom: 0,
              height: 32,
              justifyContent: 'center',
              position: 'absolute',
              right: 0,
              width: 32,
            }}
          >
            <SymbolView
              name={{
                ios: 'camera.fill',
                android: 'photo_camera',
                web: 'photo_camera',
              }}
              size={15}
              tintColor={colors.headerDark}
            />
          </View>
        </Pressable>

        <View
          style={{
            flexDirection: 'row',
            gap: spacing.sm,
            width: '100%',
          }}
        >
          <View style={{ flex: 1 }}>
            <Button
              title={hasVisiblePhoto ? 'Ganti foto' : 'Pilih foto'}
              variant="secondary"
              loading={photoBusy}
              onPress={() => void pickPhotoFromGallery()}
              style={{ marginBottom: 0 }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title="Ambil foto"
              variant="secondary"
              disabled={photoBusy}
              onPress={() => void takePhotoWithCamera()}
              style={{ marginBottom: 0 }}
            />
          </View>
        </View>

        {hasVisiblePhoto ? (
          <Pressable
            accessibilityLabel="Hapus foto profil"
            accessibilityRole="button"
            disabled={photoBusy}
            onPress={() => void handleRemovePhoto()}
            style={({ pressed }) => ({
              justifyContent: 'center',
              marginTop: spacing.xs,
              minHeight: spacing.tapMin,
              opacity: pressed ? 0.7 : 1,
              paddingHorizontal: spacing.sm,
            })}
          >
            <AppText
              variant="caption"
              style={{
                color: colors.danger,
                fontFamily: 'PlusJakartaSans_600SemiBold',
              }}
            >
              Hapus foto profil
            </AppText>
          </Pressable>
        ) : null}

        {photoError ? (
          <View style={{ marginTop: spacing.sm, width: '100%' }}>
            <InlineMessage message={photoError} />
          </View>
        ) : null}
        {photoMessage ? (
          <View style={{ marginTop: spacing.sm, width: '100%' }}>
            <InlineMessage message={photoMessage} success />
          </View>
        ) : null}
      </Card>

      <Card>
        <TextField
          autoCapitalize="words"
          error={fieldErrors.name?.[0]}
          label="Nama"
          onChangeText={setName}
          value={name}
        />
        <TextField
          autoCapitalize="none"
          editable={false}
          label="Email"
          value={user?.email ?? ''}
        />
        <TextField
          autoCapitalize="words"
          error={fieldErrors.business_name?.[0]}
          hint="Boleh dikosongkan."
          label="Nama usaha (opsional)"
          onChangeText={setBusinessName}
          value={businessName}
        />
        {error ? <InlineMessage message={error} /> : null}
        {saved ? (
          <InlineMessage message="Informasi akun berhasil diperbarui." success />
        ) : null}
        <Button
          title="Simpan perubahan"
          loading={saving}
          onPress={saveProfile}
        />
      </Card>
    </ScreenContainer>
  );
}

function InlineMessage({
  message,
  success = false,
}: {
  message: string;
  success?: boolean;
}) {
  return (
    <AppText
      accessibilityRole={success ? undefined : 'alert'}
      style={{
        color: success ? colors.success : colors.danger,
        marginBottom: spacing.sm,
      }}
    >
      {message}
    </AppText>
  );
}
