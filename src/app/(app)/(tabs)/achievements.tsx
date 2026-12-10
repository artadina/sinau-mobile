import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { getCertificates } from '../../../api/certificates';
import { getBadges } from '../../../api/history';
import type { Badge } from '../../../api/history';
import { AppText } from '../../../components/AppText';
import { BadgeItem } from '../../../components/HistoryComponents';
import { CertificateCard } from '../../../components/CertificateCard';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import type { CertificateRecord } from '../../../utils/certificates';

type AchievementData = {
  badges: Badge[];
  certificates: CertificateRecord[];
};

type AchievementTab = 'badges' | 'certificates';

export default function AchievementsScreen() {
  const [activeTab, setActiveTab] = useState<AchievementTab>('badges');
  const load = useCallback(async (): Promise<AchievementData> => {
    const [badges, certificates] = await Promise.all([
      getBadges(),
      getCertificates(),
    ]);
    return { badges, certificates };
  }, []);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState message="Memuat pencapaian..." />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState
          message="Pencapaian belum bisa dimuat. Silakan coba lagi."
          onRetry={retry}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        Pencapaian
      </AppText>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.md,
        }}
      >
        {([
          ['badges', 'Lencana'],
          ['certificates', 'Sertifikat'],
        ] as const).map(([tab, title]) => {
          const selected = activeTab === tab;
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setActiveTab(tab)}
              style={{
                alignItems: 'center',
                backgroundColor: selected ? colors.primarySoft : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
                borderRadius: spacing.buttonRadius,
                borderWidth: 1,
                flex: 1,
                justifyContent: 'center',
                minHeight: spacing.buttonHeight,
                paddingHorizontal: spacing.sm,
              }}
            >
              <AppText variant="bodyStrong">{title}</AppText>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'badges' ? (
        state.data.badges.length === 0 ? (
          <EmptyState
            title="Belum ada lencana"
            description="Selesaikan semua unit dan post-test untuk mendapatkannya."
          />
        ) : (
          state.data.badges.map((badge) => (
            <BadgeItem key={badge.id} badge={badge} />
          ))
        )
      ) : state.data.certificates.length === 0 ? (
        <EmptyState
          title="Belum ada sertifikat"
          description="Sertifikat yang kamu dapatkan akan tampil di sini."
        />
      ) : (
        state.data.certificates.map((certificate, index) => (
          <CertificateCard
            key={certificate.id ?? certificate.certificate_number ?? index}
            certificate={certificate}
            onPress={
              certificate.id === undefined
                ? undefined
                : () =>
                    router.push({
                      pathname: '/certificates/[certificateId]',
                      params: { certificateId: String(certificate.id) },
                    })
            }
          />
        ))
      )}
    </ScreenContainer>
  );
}
