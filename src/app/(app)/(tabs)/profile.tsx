import { useCallback, useState, type ComponentProps } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { getCertificates } from '../../../api/certificates';
import { getBadges, getProgress } from '../../../api/history';
import { useAuth } from '../../../auth/AuthProvider';
import { AppText } from '../../../components/AppText';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { spacing } from '../../../theme/spacing';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

type ProfileStats = {
  completedModules: number;
  certificateCount: number;
  badgeCount: number;
};

function getInitials(name?: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return 'S';
  return trimmed.charAt(0).toUpperCase();
}

export default function ProfileScreen() {
  const { user, profilePhotoUri, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [failedPhotoUri, setFailedPhotoUri] = useState<string | null>(null);
  const showProfilePhoto =
    Boolean(profilePhotoUri) && failedPhotoUri !== profilePhotoUri;

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
    }, [])
  );

  const loadStats = useCallback(async (): Promise<ProfileStats> => {
    const [progress, certificates, badges] = await Promise.all([
      getProgress(),
      getCertificates(),
      getBadges(),
    ]);
    const completedModules = progress.filter(
      (item) =>
        item.post_test.status === 'completed' &&
        item.units_completed === item.units_total
    ).length;
    return {
      completedModules,
      certificateCount: certificates.length,
      badgeCount: badges.length,
    };
  }, []);

  const { state: statsState } = useApiData(loadStats, { refreshOnFocus: true });

  const signOut = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Sesi sudah ditutup',
        error instanceof Error
          ? error.message
          : 'Sesi ditutup di perangkat ini, tetapi server tidak dapat dihubungi.'
      );
    } finally {
      setLoggingOut(false);
    }
  };

  const displayName = user?.name?.trim() || 'Pengguna Sinau';
  const appVersion = Constants.expoConfig?.version;

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: colors.headerDark,
        backgroundImage: colors.headerGradient,
        flex: 1,
      }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Maroon Profile Header */}
        <View
          style={{
            overflow: 'hidden',
            paddingBottom: spacing.xxl + spacing.md,
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.md,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              backgroundColor: colors.glassFillSubtle,
              borderRadius: 90,
              height: 140,
              position: 'absolute',
              right: -32,
              top: -36,
              width: 140,
            }}
          />

          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              gap: spacing.md,
            }}
          >
            <View style={{ position: 'relative' }}>
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.roseAccent,
                  borderColor: colors.surface,
                  borderRadius: 34,
                  borderWidth: 2.5,
                  height: 68,
                  justifyContent: 'center',
                  overflow: 'hidden',
                  width: 68,
                }}
              >
                {showProfilePhoto && profilePhotoUri ? (
                  <Image
                    accessibilityLabel={`Foto profil ${displayName}`}
                    contentFit="cover"
                    onError={() => setFailedPhotoUri(profilePhotoUri)}
                    source={{ uri: profilePhotoUri }}
                    style={{ height: 68, width: 68 }}
                  />
                ) : (
                  <AppText
                    variant="title"
                    style={{
                      color: colors.surface,
                      fontSize: 28,
                      lineHeight: 34,
                    }}
                  >
                    {getInitials(user?.name)}
                  </AppText>
                )}
              </View>
              {user?.consent_given ? (
                <View
                  accessibilityLabel="Persetujuan data aktif"
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.goldBadgeBg,
                    borderColor: colors.headerDark,
                    borderRadius: 12,
                    borderWidth: 2,
                    bottom: -2,
                    height: 24,
                    justifyContent: 'center',
                    position: 'absolute',
                    right: -2,
                    width: 24,
                  }}
                >
                  <SymbolView
                    name={{
                      ios: 'checkmark',
                      android: 'check',
                      web: 'check',
                    }}
                    size={12}
                    tintColor={colors.headerDark}
                  />
                </View>
              ) : null}
            </View>

            <View style={{ flex: 1 }}>
              <AppText
                variant="caption"
                style={{
                  color: colors.primaryMutedText,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 12,
                  letterSpacing: 0.8,
                  lineHeight: 16,
                  marginBottom: spacing.xxs,
                  textTransform: 'uppercase',
                }}
              >
                Profil saya
              </AppText>
              <AppText
                numberOfLines={2}
                variant="title"
                style={{
                  color: colors.surface,
                  fontSize: 24,
                  lineHeight: 30,
                }}
              >
                {displayName}
              </AppText>
              {user?.email ? (
                <AppText
                  numberOfLines={1}
                  variant="caption"
                  style={{
                    color: colors.primarySoft,
                    fontSize: 13,
                    lineHeight: 18,
                  }}
                >
                  {user.email}
                </AppText>
              ) : null}
              {user?.business_name ? (
                <AppText
                  numberOfLines={1}
                  variant="caption"
                  style={{
                    color: colors.primaryMutedText,
                    fontSize: 12,
                    lineHeight: 16,
                    marginTop: 2,
                  }}
                >
                  {user.business_name}
                </AppText>
              ) : null}
            </View>
          </View>

          <View
            style={{
              alignItems: 'flex-end',
              marginTop: spacing.sm,
            }}
          >
            <Pressable
              accessibilityHint="Buka halaman edit profile"
              accessibilityLabel="Edit Profile"
              accessibilityRole="button"
              onPress={() => router.push('/account/information')}
              style={({ pressed }) => ({
                alignItems: 'center',
                backgroundColor: colors.glassFillLight,
                borderColor: colors.glassBorderLight,
                borderRadius: 999,
                borderWidth: spacing.hairline,
                justifyContent: 'center',
                minHeight: 40,
                opacity: pressed ? 0.85 : 1,
                paddingHorizontal: spacing.md,
              })}
            >
              <AppText
                variant="caption"
                style={{
                  color: colors.surface,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                Edit Profile
              </AppText>
            </Pressable>
          </View>
        </View>

        {/* Cream Rounded Sheet */}
        <View
          style={{
            backgroundColor: colors.screenBackground,
            backgroundImage: colors.screenGradient,
            borderTopLeftRadius: spacing.sheetRadius,
            borderTopRightRadius: spacing.sheetRadius,
            flex: 1,
            paddingBottom: spacing.tabBarClearance,
            paddingHorizontal: spacing.xl,
          }}
        >
          {/* Floating 3-Column Achievement Stats Card */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: spacing.cardRadius + 4,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              marginBottom: spacing.xl,
              marginTop: -spacing.xl,
              paddingVertical: spacing.md,
              ...shadows.card,
            }}
          >
            <StatColumn
              accessibilityHint="Buka halaman Pencapaian"
              label="Modul selesai"
              onPress={() =>
                router.push({
                  pathname: '/(app)/(tabs)/achievements',
                  params: { tab: 'certificates' },
                })
              }
              value={
                statsState.status === 'ready'
                  ? String(statsState.data.completedModules)
                  : '-'
              }
            />
            <View
              style={{
                backgroundColor: colors.border,
                width: spacing.hairline,
              }}
            />
            <StatColumn
              accessibilityHint="Buka halaman Pencapaian tab Sertifikat"
              label="Sertifikat"
              onPress={() =>
                router.push({
                  pathname: '/(app)/(tabs)/achievements',
                  params: { tab: 'certificates' },
                })
              }
              value={
                statsState.status === 'ready'
                  ? String(statsState.data.certificateCount)
                  : '-'
              }
            />
            <View
              style={{
                backgroundColor: colors.border,
                width: spacing.hairline,
              }}
            />
            <StatColumn
              accessibilityHint="Buka halaman Pencapaian tab Lencana"
              label="Lencana"
              onPress={() =>
                router.push({
                  pathname: '/(app)/(tabs)/achievements',
                  params: { tab: 'badges' },
                })
              }
              value={
                statsState.status === 'ready'
                  ? String(statsState.data.badgeCount)
                  : '-'
              }
            />
          </View>

          {/* Akun Section */}
          <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
            Akun
          </AppText>
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: spacing.cardRadius,
              borderWidth: spacing.hairline,
              marginBottom: spacing.lg,
              paddingHorizontal: spacing.sm,
              ...shadows.card,
            }}
          >
            <ProfileMenuItem
              onPress={() => router.push('/account/information')}
              subtitle="Foto profil, nama, email, dan nama usaha"
              symbol={{
                ios: 'person.text.rectangle',
                android: 'badge',
                web: 'badge',
              }}
              title="Informasi akun"
            />
            <ProfileMenuItem
              last
              onPress={() => router.push('/account/password')}
              subtitle="Perbarui password akun Anda"
              symbol={{
                ios: 'key.fill',
                android: 'vpn_key',
                web: 'vpn_key',
              }}
              title="Ubah password"
            />
          </View>

          {/* Akun dan akses Section */}
          <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
            Akun dan akses
          </AppText>
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: spacing.cardRadius,
              borderWidth: spacing.hairline,
              marginBottom: spacing.xl,
              paddingHorizontal: spacing.sm,
              ...shadows.card,
            }}
          >
            <ProfileMenuItem
              destructive
              last
              onPress={() => router.push('/account/delete')}
              subtitle="Hapus akun dan data Anda"
              symbol={{
                ios: 'trash.fill',
                android: 'delete_outline',
                web: 'delete_outline',
              }}
              title="Hapus akun"
            />
          </View>

          {/* FR-L03: Learner dapat keluar dari akun melalui aplikasi. */}
          <Pressable
            accessibilityLabel="Keluar dari akun"
            accessibilityRole="button"
            accessibilityState={{ busy: loggingOut, disabled: loggingOut }}
            disabled={loggingOut}
            onPress={signOut}
            style={({ pressed }) => ({
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              borderRadius: 999,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              gap: spacing.xs,
              justifyContent: 'center',
              minHeight: spacing.buttonHeight,
              opacity: loggingOut ? 0.65 : pressed ? 0.88 : 1,
              paddingHorizontal: spacing.lg,
              ...shadows.card,
            })}
          >
            <SymbolView
              name={{
                ios: 'rectangle.portrait.and.arrow.right',
                android: 'logout',
                web: 'logout',
              }}
              size={20}
              tintColor={colors.primary}
            />
            <AppText
              variant="bodyStrong"
              style={{ color: colors.primary }}
            >
              {loggingOut ? 'Keluar...' : 'Keluar dari akun'}
            </AppText>
          </Pressable>

          {appVersion ? (
            <AppText
              variant="caption"
              style={{
                fontSize: 13,
                lineHeight: 18,
                marginTop: spacing.lg,
                textAlign: 'center',
              }}
            >
              Sinau versi {appVersion}
            </AppText>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatColumn({
  value,
  label,
  accessibilityHint,
  onPress,
}: {
  value: string;
  label: string;
  accessibilityHint: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={`${label}: ${value}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        minHeight: spacing.tapMin,
        opacity: pressed ? 0.75 : 1,
        paddingHorizontal: spacing.xs,
      })}
    >
      <AppText
        variant="metric"
        style={{ color: colors.primary, marginBottom: spacing.xxs }}
      >
        {value}
      </AppText>
      <AppText
        variant="caption"
        style={{
          fontSize: 12,
          lineHeight: 16,
          textAlign: 'center',
        }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

function ProfileMenuItem({
  title,
  subtitle,
  symbol,
  destructive = false,
  last = false,
  onPress,
}: {
  title: string;
  subtitle: string;
  symbol: SymbolName;
  destructive?: boolean;
  last?: boolean;
  onPress: () => void;
}) {
  const iconBg = destructive ? colors.primarySoft : colors.primarySoft;
  const iconTint = destructive ? colors.danger : colors.primary;

  return (
    <Pressable
      accessibilityLabel={`${title}. ${subtitle}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        borderBottomColor: colors.border,
        borderBottomWidth: last ? 0 : spacing.hairline,
        flexDirection: 'row',
        gap: spacing.sm,
        minHeight: spacing.tapMin + spacing.sm,
        opacity: pressed ? 0.75 : 1,
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.sm,
      })}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: iconBg,
          borderRadius: spacing.inputRadius,
          height: 40,
          justifyContent: 'center',
          width: 40,
        }}
      >
        <SymbolView name={symbol} size={20} tintColor={iconTint} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText
          variant="bodyStrong"
          style={{
            color: destructive ? colors.danger : colors.text,
            fontSize: 16,
            lineHeight: 22,
          }}
        >
          {title}
        </AppText>
        <AppText variant="caption" style={{ fontSize: 13, lineHeight: 18 }}>
          {subtitle}
        </AppText>
      </View>
      <SymbolView
        name={{
          ios: 'chevron.right',
          android: 'arrow_forward',
          web: 'arrow_forward',
        }}
        size={18}
        tintColor={destructive ? colors.danger : colors.textMuted}
      />
    </Pressable>
  );
}
