import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import { getCertificates } from '../../../api/certificates';
import { getBadges, type Badge } from '../../../api/history';
import { getModuleDetail, type ModuleDetail } from '../../../api/learning';
import { getTestInfo, type TestInfo } from '../../../api/tests';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { BadgeItem } from '../../../components/HistoryComponents';
import { LoadingState } from '../../../components/LoadingState';
import {
  MaroonHeaderBanner,
  MaroonSheetHeader,
} from '../../../components/MaroonSheetHeader';
import { ModuleForum } from '../../../components/ModuleForum';
import { ModuleTimelineStep } from '../../../components/ModuleTimelineStep';
import { ProgressBar } from '../../../components/ProgressBar';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { spacing } from '../../../theme/spacing';
import { formatCertificateShortDate } from '../../../utils/achievements';
import type { CertificateRecord } from '../../../utils/certificates';
import {
  buildOrderedModuleTimeline,
  findModuleBadge,
  findModuleCertificate,
  getModuleCondition,
  getPrimaryModuleAction,
  getVisibleModuleTabs,
  isPreTestCompleted,
  type ModuleDetailTabKey,
  type TimelineStepItem,
} from '../../../utils/moduleDetailTimeline';
import {
  clampProgressPercentage,
  formatModuleCreatorName,
  formatModuleLearnerCount,
} from '../../../utils/moduleProgress';

type OptionalModuleMetadata = ModuleDetail & {
  difficulty?: string | null;
  active_until?: string | null;
};

type ModuleDetailScreenData = {
  module: OptionalModuleMetadata;
  preTestInfo: TestInfo | null;
  postTestInfo: TestInfo | null;
  badges: Badge[];
  certificates: CertificateRecord[];
};

const HAS_FORUM_ENDPOINT = true;
const HAS_DOWNLOAD_ENDPOINT = false;

function HeaderChip({ label }: { label: string }) {
  return (
    <View
      style={{
        backgroundColor: colors.glassFillLight,
        borderColor: colors.glassBorderLight,
        borderRadius: spacing.pillRadius,
        borderWidth: spacing.hairline,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
      }}
    >
      <AppText
        variant="caption"
        style={{
          color: colors.surface,
          fontFamily: 'PlusJakartaSans_600SemiBold',
        }}
      >
        {label}
      </AppText>
    </View>
  );
}

export default function ModuleDetailScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<ModuleDetailTabKey>('materi');
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [objectivesExpanded, setObjectivesExpanded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
    }, [])
  );

  const { moduleId: routeModuleId } = useLocalSearchParams<{
    moduleId: string;
  }>();
  const moduleId = Array.isArray(routeModuleId)
    ? routeModuleId[0]
    : routeModuleId;

  const load = useCallback(async (): Promise<ModuleDetailScreenData> => {
    if (!moduleId) throw new Error('Modul tidak dapat ditemukan.');
    const module = await getModuleDetail(moduleId);
    const [preResult, postResult, badgesResult, certsResult] =
      await Promise.allSettled([
        getTestInfo(moduleId, 'pre'),
        getTestInfo(moduleId, 'post'),
        getBadges(),
        getCertificates(),
      ]);
    return {
      module,
      preTestInfo:
        preResult.status === 'fulfilled' ? preResult.value : null,
      postTestInfo:
        postResult.status === 'fulfilled' ? postResult.value : null,
      badges: badgesResult.status === 'fulfilled' ? badgesResult.value : [],
      certificates:
        certsResult.status === 'fulfilled' ? certsResult.value : [],
    };
  }, [moduleId]);

  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  const visibleTabs = useMemo(
    () =>
      getVisibleModuleTabs({
        hasForumEndpoint: HAS_FORUM_ENDPOINT,
        hasDownloadEndpoint: HAS_DOWNLOAD_ENDPOINT,
      }),
    []
  );

  const handleBack = () =>
    router.canGoBack()
      ? router.back()
      : router.replace('/(app)/(tabs)/modules');

  if (state.status === 'loading') {
    return (
      <MaroonSheetHeader
        eyebrow="Detail modul"
        onBack={handleBack}
        showCapIllustration
        title="Memuat modul"
      >
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <LoadingState message="Memuat detail modul..." />
        </View>
      </MaroonSheetHeader>
    );
  }

  if (state.status === 'error') {
    return (
      <MaroonSheetHeader
        eyebrow="Detail modul"
        onBack={handleBack}
        showCapIllustration
        title="Detail modul"
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <ErrorState message={state.message} onRetry={retry} />
        </View>
      </MaroonSheetHeader>
    );
  }

  const { module, preTestInfo, postTestInfo, badges, certificates } =
    state.data;
  const preTestComplete = isPreTestCompleted(module);
  const archived = module.status === 'archived';
  const progressValue = clampProgressPercentage(module.progress_percentage);
  const positionLabel =
    module.progress?.position_label?.trim() ||
    'Posisi belajar belum tersedia';

  const timeline = buildOrderedModuleTimeline({
    module,
    preTestInfo,
    postTestInfo,
  });
  const condition = getModuleCondition({
    module,
    preTestInfo,
    postTestInfo,
  });
  const primaryAction = getPrimaryModuleAction({
    module,
    timeline,
    condition,
  });

  const moduleBadge =
    condition === 'completed' ? findModuleBadge(badges, module.id) : null;
  const moduleCertificate =
    condition === 'completed'
      ? findModuleCertificate(certificates, module.title)
      : null;

  const openStep = (step: TimelineStepItem) => {
    if (step.locked || archived) return;
    if (step.kind === 'pre_test') {
      router.push({
        pathname: '/modules/[moduleId]/tests/[type]',
        params: { moduleId: String(module.id), type: 'pre' },
      });
      return;
    }
    if (step.kind === 'post_test') {
      router.push({
        pathname: '/modules/[moduleId]/tests/[type]',
        params: { moduleId: String(module.id), type: 'post' },
      });
      return;
    }
    if (step.unitId !== undefined) {
      router.push({
        pathname: '/units/[unitId]',
        params: {
          unitId: String(step.unitId),
          moduleId: String(module.id),
          fromModule: '1',
          title: step.title,
        },
      });
    }
  };

  const triggerPrimaryAction = () => {
    if (primaryAction.disabled || !primaryAction.target) return;
    if (primaryAction.target.kind === 'test') {
      router.push({
        pathname: '/modules/[moduleId]/tests/[type]',
        params: {
          moduleId: String(module.id),
          type: primaryAction.target.type,
        },
      });
      return;
    }
    router.push({
      pathname: '/units/[unitId]',
      params: {
        unitId: String(primaryAction.target.unitId),
        moduleId: String(module.id),
        fromModule: '1',
      },
    });
  };

  const difficulty = module.difficulty?.trim();
  const activeUntil = module.active_until?.trim();
  const creatorLabel = formatModuleCreatorName(module.creator_name);
  const learnerCountLabel = formatModuleLearnerCount(module.learner_count);
  const safeBottomPadding = Math.max(insets.bottom, spacing.md);

  const scrollableTopContent = (
    <View
      style={{
        backgroundColor: colors.headerDark,
        backgroundImage: colors.headerGradient,
      }}
    >
      <MaroonHeaderBanner
        eyebrow="Detail modul"
        headerFooter={
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.xs,
            }}
          >
            {difficulty ? (
              <HeaderChip label={`Tingkat: ${difficulty}`} />
            ) : null}
            {creatorLabel ? <HeaderChip label={creatorLabel} /> : null}
            <HeaderChip label={`${module.units.length} unit`} />
            {learnerCountLabel ? (
              <HeaderChip label={learnerCountLabel} />
            ) : null}
            {activeUntil ? (
              <HeaderChip
                label={`Tersedia sampai ${formatCertificateShortDate(activeUntil)}`}
              />
            ) : null}
          </View>
        }
        onBack={handleBack}
        showCapIllustration
        title={module.title}
      />

      <View
        style={{
          backgroundColor: colors.screenBackground,
          backgroundImage: colors.screenGradient,
          borderTopLeftRadius: spacing.sheetRadius,
          borderTopRightRadius: spacing.sheetRadius,
          paddingBottom: spacing.sm,
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: spacing.cardRadius,
            borderWidth: spacing.hairline,
            marginBottom: spacing.md,
            padding: spacing.md,
            ...shadows.card,
          }}
        >
          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: spacing.xs,
            }}
          >
            <AppText
              variant="caption"
              style={{
                color: colors.text,
                flex: 1,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                marginRight: spacing.xs,
              }}
            >
              {positionLabel}
            </AppText>
            <AppText
              variant="caption"
              style={{
                color: colors.primary,
                fontFamily: 'PlusJakartaSans_700Bold',
              }}
            >
              {progressValue}%
            </AppText>
          </View>
          <ProgressBar
            label={`Progres modul ${progressValue}%`}
            progress={progressValue}
          />
        </View>

        {visibleTabs.length > 1 ? (
          <View
            accessibilityRole="tablist"
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: spacing.pillRadius,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              padding: spacing.xxs,
              ...shadows.card,
            }}
          >
            {visibleTabs.map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  accessibilityLabel={tab.label}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setActiveTab(tab.key)}
                  style={({ pressed }) => ({
                    alignItems: 'center',
                    backgroundColor: selected
                      ? colors.primary
                      : 'transparent',
                    borderRadius: spacing.pillRadius,
                    flex: 1,
                    justifyContent: 'center',
                    minHeight: spacing.tapMin,
                    opacity: pressed ? 0.88 : 1,
                    paddingHorizontal: spacing.xs,
                  })}
                >
                  <AppText
                    variant="caption"
                    style={{
                      color: selected ? colors.surface : colors.text,
                      fontFamily: selected
                        ? 'PlusJakartaSans_700Bold'
                        : 'PlusJakartaSans_600SemiBold',
                    }}
                  >
                    {tab.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: colors.headerDark,
        backgroundImage: colors.headerGradient,
        flex: 1,
      }}
    >
      {activeTab === 'forum' && HAS_FORUM_ENDPOINT ? (
        <ModuleForum
          archived={archived}
          moduleId={module.id}
          moduleTitle={module.title}
          preTestComplete={preTestComplete}
          topContent={scrollableTopContent}
          units={module.units}
        />
      ) : (
        <View
          style={{
            backgroundColor: colors.screenBackground,
            backgroundImage: colors.screenGradient,
            flex: 1,
          }}
        >
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
            }}
            showsVerticalScrollIndicator={false}
          >
            {scrollableTopContent}
            <View
              style={{
                backgroundColor: colors.screenBackground,
                backgroundImage: colors.screenGradient,
                flex: 1,
                paddingBottom: spacing.xl,
                paddingHorizontal: spacing.xl,
                paddingTop: spacing.xs,
              }}
            >
              {archived ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.warningSoft,
                    borderColor: colors.warningBorder,
                    borderRadius: spacing.cardRadius,
                    borderWidth: spacing.hairline,
                    flexDirection: 'row',
                    gap: spacing.sm,
                    marginBottom: spacing.md,
                    padding: spacing.md,
                  }}
                >
                  <SymbolView
                    name={{
                      ios: 'exclamationmark.triangle.fill',
                      android: 'warning',
                      web: 'warning',
                    }}
                    size={spacing.iconSize}
                    tintColor={colors.warning}
                  />
                  <AppText
                    variant="bodyStrong"
                    style={{ color: colors.warning, flex: 1 }}
                  >
                    Modul ini sudah tidak aktif.
                  </AppText>
                </View>
              ) : null}

              {condition === 'completed' ? (
                <View
                  style={{
                    backgroundColor: colors.headerDark,
                    borderRadius: spacing.cardRadius,
                    marginBottom: spacing.md,
                    padding: spacing.lg,
                    ...shadows.card,
                  }}
                >
                  <View
                    style={{
                      alignItems: 'center',
                      flexDirection: 'row',
                      gap: spacing.sm,
                      marginBottom: spacing.sm,
                    }}
                  >
                    <View
                      style={{
                        alignItems: 'center',
                        backgroundColor: colors.goldBadgeBg,
                        borderRadius: spacing.inputRadius,
                        height: spacing.tileSize,
                        justifyContent: 'center',
                        width: spacing.tileSize,
                      }}
                    >
                      <SymbolView
                        name={{
                          ios: 'rosette',
                          android: 'workspace_premium',
                          web: 'workspace_premium',
                        }}
                        size={spacing.iconSize}
                        tintColor={colors.headerDark}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppText
                        variant="heading"
                        style={{ color: colors.surface }}
                      >
                        Kamu menuntaskan modul ini
                      </AppText>
                      <AppText
                        variant="caption"
                        style={{ color: colors.primaryMutedText }}
                      >
                        Semua unit dan evaluasi akhir sudah selesai.
                      </AppText>
                    </View>
                  </View>

                  {moduleBadge ? <BadgeItem badge={moduleBadge} /> : null}

                  {moduleCertificate ? (
                    <View
                      style={{
                        backgroundColor: colors.glassFillLight,
                        borderColor: colors.glassBorderLight,
                        borderRadius: spacing.inputRadius,
                        borderWidth: spacing.hairline,
                        marginBottom: spacing.sm,
                        padding: spacing.md,
                      }}
                    >
                      <AppText
                        variant="bodyStrong"
                        style={{
                          color: colors.surface,
                          marginBottom: spacing.xxs,
                        }}
                      >
                        {moduleCertificate.title?.trim() ||
                          moduleCertificate.module_title?.trim() ||
                          'Sertifikat modul'}
                      </AppText>
                      {moduleCertificate.certificate_number ? (
                        <AppText
                          variant="caption"
                          style={{
                            color: colors.primaryMutedText,
                            marginBottom: spacing.sm,
                          }}
                        >
                          {moduleCertificate.certificate_number}
                        </AppText>
                      ) : null}
                      {moduleCertificate.id !== undefined ? (
                        <Pressable
                          accessibilityHint="Buka detail sertifikat modul"
                          accessibilityLabel="Lihat sertifikat"
                          accessibilityRole="button"
                          onPress={() =>
                            router.push({
                              pathname: '/certificates/[certificateId]',
                              params: {
                                certificateId: String(moduleCertificate.id),
                              },
                            })
                          }
                          style={({ pressed }) => ({
                            alignItems: 'center',
                            backgroundColor: colors.goldBadgeBg,
                            borderRadius: spacing.pillRadius,
                            justifyContent: 'center',
                            minHeight: spacing.tapMin,
                            opacity: pressed ? 0.85 : 1,
                            paddingHorizontal: spacing.md,
                          })}
                        >
                          <AppText
                            variant="bodyStrong"
                            style={{ color: colors.headerDark }}
                          >
                            Lihat sertifikat
                          </AppText>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}

                  <Pressable
                    accessibilityHint="Buka riwayat modul di layar Riwayat"
                    accessibilityLabel="Lihat hasil di Riwayat"
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: '/history/[moduleId]',
                        params: { moduleId: String(module.id) },
                      })
                    }
                    style={({ pressed }) => ({
                      alignItems: 'center',
                      backgroundColor: colors.surface,
                      borderRadius: spacing.pillRadius,
                      justifyContent: 'center',
                      minHeight: spacing.tapMin,
                      opacity: pressed ? 0.88 : 1,
                      paddingHorizontal: spacing.md,
                    })}
                  >
                    <AppText
                      variant="bodyStrong"
                      style={{ color: colors.primary }}
                    >
                      Lihat hasil di Riwayat
                    </AppText>
                  </Pressable>
                </View>
              ) : null}

              {module.description ? (
                <Card>
                  <AppText
                    numberOfLines={descriptionExpanded ? undefined : 2}
                    variant="body"
                  >
                    {module.description}
                  </AppText>
                  <Pressable
                    accessibilityLabel={
                      descriptionExpanded
                        ? 'Tampilkan deskripsi lebih ringkas'
                        : 'Lihat deskripsi selengkapnya'
                    }
                    accessibilityRole="button"
                    onPress={() =>
                      setDescriptionExpanded((expanded) => !expanded)
                    }
                    style={{
                      alignSelf: 'flex-start',
                      justifyContent: 'center',
                      minHeight: spacing.tapMin,
                      paddingTop: spacing.xs,
                    }}
                  >
                    <AppText
                      variant="bodyStrong"
                      style={{ color: colors.primary }}
                    >
                      {descriptionExpanded ? 'Tutup' : 'Selengkapnya'}
                    </AppText>
                  </Pressable>
                </Card>
              ) : null}

              {module.learning_objectives ? (
                <Card>
                  <Pressable
                    accessibilityHint="Buka atau tutup tujuan pembelajaran"
                    accessibilityLabel="Tujuan pembelajaran"
                    accessibilityRole="button"
                    accessibilityState={{ expanded: objectivesExpanded }}
                    onPress={() =>
                      setObjectivesExpanded((expanded) => !expanded)
                    }
                    style={{
                      alignItems: 'center',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      minHeight: spacing.tapMin,
                    }}
                  >
                    <AppText variant="heading" style={{ flex: 1 }}>
                      Tujuan pembelajaran
                    </AppText>
                    <SymbolView
                      name={
                        objectivesExpanded
                          ? {
                              ios: 'chevron.up',
                              android: 'expand_less',
                              web: 'expand_less',
                            }
                          : {
                              ios: 'chevron.down',
                              android: 'expand_more',
                              web: 'expand_more',
                            }
                      }
                      size={spacing.iconSize}
                      tintColor={colors.primary}
                    />
                  </Pressable>
                  {objectivesExpanded ? (
                    <AppText variant="body" style={{ marginTop: spacing.sm }}>
                      {module.learning_objectives}
                    </AppText>
                  ) : null}
                </Card>
              ) : null}

              <AppText
                variant="heading"
                style={{ marginBottom: spacing.md, marginTop: spacing.xs }}
              >
                Langkah belajar
              </AppText>

              {timeline.length === 0 ? (
                <EmptyState
                  title="Langkah belajar belum tersedia"
                  description="Materi modul akan tampil setelah tersedia dari server."
                />
              ) : (
                <View>
                  {timeline.map((step, index) => (
                    <ModuleTimelineStep
                      key={step.key}
                      archived={archived}
                      highlighted={
                        condition === 'ready_for_post_test' &&
                        step.kind === 'post_test' &&
                        !step.locked
                      }
                      isFirst={index === 0}
                      isLast={index === timeline.length - 1}
                      onPress={() => openStep(step)}
                      step={step}
                    />
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          <View
            style={{
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: spacing.hairline,
              paddingBottom: safeBottomPadding,
              paddingHorizontal: spacing.xl,
              paddingTop: spacing.sm,
              ...shadows.card,
            }}
          >
            <Button
              disabled={primaryAction.disabled}
              onPress={triggerPrimaryAction}
              title={primaryAction.label}
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
