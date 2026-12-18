import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SymbolView } from 'expo-symbols';
import {
  completeUnit,
  getUnit,
  updateUnitProgress,
  type UnitCompletion,
} from '../../../api/learning';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import {
  MaroonHeaderBanner,
  MaroonSheetHeader,
} from '../../../components/MaroonSheetHeader';
import {
  UnitVideoPlayer,
  type UnitVideoPlayerHandle,
} from '../../../components/UnitVideoPlayer';
import { UnitReadingContent } from '../../../components/UnitReadingContent';
import { UnitReadingDownload } from '../../../components/UnitReadingDownload';
import { useAuth } from '../../../auth/AuthProvider';
import { useApiData } from '../../../hooks/useApiData';
import { hasCompletedUnitQuiz } from '../../../storage/unitQuizHistory';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
import { spacing } from '../../../theme/spacing';
import { formatDuration } from '../../../utils/formatDuration';
import { parseReadingPdfAvailability } from '../../../utils/readingDownload';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function UnitScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    unitId?: string;
    moduleId?: string;
    fromModule?: string;
  }>();
  const unitId = firstParam(params.unitId);
  const moduleId = firstParam(params.moduleId);
  const fromModule = firstParam(params.fromModule) === '1';
  const load = useCallback(async () => {
    if (!unitId) throw new Error('Unit tidak dapat ditemukan.');
    return getUnit(unitId);
  }, [unitId]);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });
  const playerRef = useRef<UnitVideoPlayerHandle>(null);
  const latestPosition = useRef(0);
  const lastSavedPosition = useRef<number | null>(null);
  const queuedPosition = useRef<number | null>(null);
  const isSaving = useRef(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushPositionRef = useRef<() => Promise<void>>(async () => undefined);
  const [videoErrorState, setVideoErrorState] = useState<{
    unitId: string;
    message: string;
  } | null>(null);
  const [videoAttempt, setVideoAttempt] = useState(0);
  const [currentPosition, setCurrentPosition] = useState<{
    unitId: string;
    seconds: number;
  } | null>(null);
  const [completion, setCompletion] = useState<UnitCompletion | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [completionFeedback, setCompletionFeedback] = useState<{
    unitId: string;
    error: string | null;
    message: string | null;
  } | null>(null);
  const [quizCompletedState, setQuizCompletedState] = useState<{
    unitId: string;
    completed: boolean;
  } | null>(null);
  const completionRequest = useRef<Promise<UnitCompletion> | null>(null);

  const activeCompletion =
    unitId && completion?.unit_id === Number(unitId) ? completion : null;
  const videoError =
    unitId && videoErrorState?.unitId === unitId ? videoErrorState.message : null;
  const completionError =
    unitId && completionFeedback?.unitId === unitId
      ? completionFeedback.error
      : null;
  const completionMessage =
    unitId && completionFeedback?.unitId === unitId
      ? completionFeedback.message
      : null;

  const setVideoError = useCallback(
    (message: string | null) => {
      if (!unitId || !message) {
        setVideoErrorState(null);
        return;
      }
      setVideoErrorState({ unitId, message });
    },
    [unitId]
  );

  const resolvedModuleId =
    moduleId ?? (state.status === 'ready' ? String(state.data.module.id) : undefined);

  // FR-L10, AC-15: serialize 10-second position updates and retry failures quietly.
  const flushPosition = useCallback(async () => {
    if (isSaving.current || !unitId) return;
    isSaving.current = true;
    try {
      while (queuedPosition.current !== null) {
        const position = queuedPosition.current;
        queuedPosition.current = null;
        if (position === lastSavedPosition.current) continue;
        try {
          await updateUnitProgress(unitId, position);
          lastSavedPosition.current = position;
        } catch {
          queuedPosition.current = latestPosition.current;
          if (retryTimer.current) clearTimeout(retryTimer.current);
          retryTimer.current = setTimeout(() => {
            retryTimer.current = null;
            void flushPositionRef.current();
          }, 10000);
          break;
        }
      }
    } finally {
      isSaving.current = false;
    }
  }, [unitId]);
  useEffect(() => {
    flushPositionRef.current = flushPosition;
  }, [flushPosition]);

  const queuePosition = useCallback(
    (seconds: number, force = false) => {
      const position = Math.max(0, Math.floor(seconds));
      latestPosition.current = position;
      if (unitId) setCurrentPosition({ unitId, seconds: position });
      if (!force && position === lastSavedPosition.current) return;
      queuedPosition.current = position;
      void flushPosition();
    },
    [flushPosition, unitId]
  );

  useEffect(() => {
    if (state.status !== 'ready') return;
    const position = state.data.last_video_pos ?? 0;
    latestPosition.current = position;
    lastSavedPosition.current = position;
    queuedPosition.current = null;
  }, [state]);

  const pauseAndSave = useCallback(async () => {
    queuePosition(latestPosition.current, true);
    const position = await playerRef.current?.pauseAndGetPosition();
    if (position !== undefined) queuePosition(position, true);
  }, [queuePosition]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') void pauseAndSave();
    });
    return () => subscription.remove();
  }, [pauseAndSave]);

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      let active = true;
      if (user?.id && unitId) {
        void hasCompletedUnitQuiz(user.id, Number(unitId))
          .then((completed) => {
            if (active) setQuizCompletedState({ unitId, completed });
          })
          .catch(() => undefined);
      }
      return () => {
        active = false;
        void pauseAndSave();
      };
    }, [pauseAndSave, unitId, user])
  );

  useEffect(
    () => () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
      void flushPosition();
    },
    [flushPosition]
  );

  const requestCompletion = useCallback(async () => {
    if (!unitId) throw new Error('Unit tidak dapat ditemukan.');
    if (!completionRequest.current) {
      completionRequest.current = completeUnit(unitId).then(
        (response) => response.data
      );
    }
    try {
      return await completionRequest.current;
    } finally {
      completionRequest.current = null;
    }
  }, [unitId]);

  useEffect(() => {
    if (state.status !== 'ready' || !state.data.is_completed) return;
    let active = true;
    void requestCompletion()
      .then((result) => {
        if (!active) return;
        setCompletion(result);
        setCompletionFeedback((current) =>
          current && current.unitId === unitId && current.error ? null : current
        );
      })
      .catch(() => {
        if (active && unitId) {
          setCompletionFeedback({
            unitId,
            error:
              'Kerjakan kuis terlebih dahulu agar bisa mengakses unit berikutnya.',
            message: null,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [requestCompletion, state, unitId]);

  const markComplete = useCallback(async () => {
    if (isCompleting || !unitId) return;
    setIsCompleting(true);
    setCompletionFeedback(null);
    try {
      const result = await requestCompletion();
      setCompletion(result);
      setCompletionFeedback({
        unitId,
        error: null,
        message: 'Unit berhasil ditandai selesai.',
      });
    } catch (error) {
      setCompletionFeedback({
        unitId,
        error:
          error instanceof Error
            ? error.message
            : 'Belum berhasil menandai unit selesai. Coba lagi.',
        message: null,
      });
    } finally {
      setIsCompleting(false);
    }
  }, [isCompleting, requestCompletion, unitId]);

  const goToModule = useCallback(() => {
    if (resolvedModuleId) {
      router.dismissTo({
        pathname: '/modules/[moduleId]',
        params: { moduleId: resolvedModuleId },
      });
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(app)/(tabs)/modules');
  }, [resolvedModuleId]);

  const handleBack = useCallback(() => {
    if (fromModule && resolvedModuleId) {
      goToModule();
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    goToModule();
  }, [fromModule, goToModule, resolvedModuleId]);

  const goToNextUnit = useCallback(() => {
    if (!activeCompletion?.next_unit || !resolvedModuleId) {
      goToModule();
      return;
    }
    router.replace({
      pathname: '/units/[unitId]',
      params: {
        unitId: String(activeCompletion.next_unit.id),
        moduleId: resolvedModuleId,
        ...(fromModule ? { fromModule: '1' } : {}),
      },
    });
  }, [activeCompletion, fromModule, goToModule, resolvedModuleId]);

  const isUnitComplete =
    state.status === 'ready' &&
    (state.data.is_completed || activeCompletion !== null);

  const openUnitQuiz = useCallback(() => {
    if (!unitId) return;
    router.push({
      pathname: '/units/[unitId]/quiz',
      params: {
        unitId,
        ...(resolvedModuleId ? { moduleId: resolvedModuleId } : {}),
        fromUnit: '1',
        ...(fromModule ? { fromModule: '1' } : {}),
        isCompleted: isUnitComplete ? '1' : '0',
        ...(activeCompletion ? { nextUnitKnown: '1' } : {}),
        ...(activeCompletion?.next_unit
          ? { nextUnitId: String(activeCompletion.next_unit.id) }
          : {}),
      },
    });
  }, [activeCompletion, fromModule, isUnitComplete, resolvedModuleId, unitId]);

  if (state.status === 'loading') {
    return (
      <MaroonSheetHeader
        eyebrow="Materi unit"
        onBack={handleBack}
        title="Memuat materi"
      >
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <LoadingState />
        </View>
      </MaroonSheetHeader>
    );
  }

  if (state.status === 'error') {
    if (state.errorCode === 'pretest_required') {
      return (
        <MaroonSheetHeader
          eyebrow="Materi unit"
          onBack={handleBack}
          title="Materi terkunci"
        >
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              padding: spacing.xl,
            }}
          >
            <AppText
              variant="body"
              style={{ marginBottom: spacing.lg, textAlign: 'center' }}
            >
              Kerjakan pre-test dulu supaya materi terbuka.
            </AppText>
            <Button title="Kembali ke modul" onPress={goToModule} />
          </View>
        </MaroonSheetHeader>
      );
    }
    return (
      <MaroonSheetHeader
        eyebrow="Materi unit"
        onBack={handleBack}
        title="Materi unit"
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

  const unit = state.data;
  const isCompleted = unit.is_completed || activeCompletion !== null;
  const hasQuizAttempt =
    Boolean(unit.quiz_completed) ||
    Boolean(unit.has_quiz_attempt) ||
    (typeof unit.quiz_attempt_count === 'number' &&
      unit.quiz_attempt_count > 0) ||
    (quizCompletedState !== null &&
      quizCompletedState.unitId === unitId &&
      quizCompletedState.completed);
  const readingPdf = parseReadingPdfAvailability(unit.reading_pdf);
  const safeBottomPadding = Math.max(insets.bottom, spacing.md);

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: colors.headerDark,
        backgroundImage: colors.headerGradient,
        flex: 1,
      }}
    >
      <View style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
        >
          <MaroonHeaderBanner
            eyebrow={unit.module.title || 'Materi unit'}
            headerFooter={
              <View
                style={{
                  alignItems: 'center',
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: spacing.xs,
                }}
              >
                {unit.duration !== null ? (
                  <View
                    style={{
                      alignItems: 'center',
                      backgroundColor: colors.glassFillLight,
                      borderColor: colors.glassBorderLight,
                      borderRadius: spacing.pillRadius,
                      borderWidth: spacing.hairline,
                      flexDirection: 'row',
                      gap: spacing.xxs,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xxs,
                    }}
                  >
                    <SymbolView
                      name={{
                        ios: 'clock',
                        android: 'schedule',
                        web: 'schedule',
                      }}
                      size={13}
                      tintColor={colors.surface}
                    />
                    <AppText
                      variant="caption"
                      style={{
                        color: colors.surface,
                        fontFamily: 'PlusJakartaSans_600SemiBold',
                        fontSize: 13,
                        lineHeight: 18,
                      }}
                    >
                      {formatDuration(unit.duration)}
                    </AppText>
                  </View>
                ) : null}
                {isCompleted ? (
                  <View
                    style={{
                      alignItems: 'center',
                      backgroundColor: colors.goldBadgeBg,
                      borderRadius: spacing.pillRadius,
                      flexDirection: 'row',
                      gap: spacing.xxs,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xxs,
                    }}
                  >
                    <SymbolView
                      name={{
                        ios: 'checkmark',
                        android: 'check',
                        web: 'check',
                      }}
                      size={13}
                      tintColor={colors.headerDark}
                    />
                    <AppText
                      variant="caption"
                      style={{
                        color: colors.headerDark,
                        fontFamily: 'PlusJakartaSans_700Bold',
                        fontSize: 13,
                        lineHeight: 18,
                      }}
                    >
                      Selesai
                    </AppText>
                  </View>
                ) : null}
                {resolvedModuleId ? (
                  <Pressable
                    accessibilityHint="Buka daftar unit modul"
                    accessibilityLabel="Lihat modul"
                    accessibilityRole="button"
                    onPress={goToModule}
                    style={({ pressed }) => ({
                      alignItems: 'center',
                      backgroundColor: colors.glassFillLight,
                      borderColor: colors.glassBorderLight,
                      borderRadius: spacing.pillRadius,
                      borderWidth: spacing.hairline,
                      flexDirection: 'row',
                      gap: spacing.xxs,
                      opacity: pressed ? 0.85 : 1,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xxs,
                    })}
                  >
                    <SymbolView
                      name={{
                        ios: 'list.bullet',
                        android: 'format_list_bulleted',
                        web: 'format_list_bulleted',
                      }}
                      size={13}
                      tintColor={colors.surface}
                    />
                    <AppText
                      variant="caption"
                      style={{
                        color: colors.surface,
                        fontFamily: 'PlusJakartaSans_600SemiBold',
                        fontSize: 13,
                        lineHeight: 18,
                      }}
                    >
                      Daftar unit
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            }
            onBack={handleBack}
            title={unit.title}
          />
          <View
            style={{
              backgroundColor: colors.screenBackground,
              backgroundImage: colors.screenGradient,
              borderTopLeftRadius: spacing.sheetRadius,
              borderTopRightRadius: spacing.sheetRadius,
              flex: 1,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.lg,
              paddingBottom: spacing.xl,
            }}
          >
            {/* FR-S07, AC-16: putar video di aplikasi, tanpa membuka tautan eksternal. */}
            <UnitVideoPlayer
              key={`${unit.id}-${videoAttempt}`}
              ref={playerRef}
              source={unit.video}
              initialPosition={
                currentPosition?.unitId === String(unit.id)
                  ? currentPosition.seconds
                  : unit.last_video_pos ?? 0
              }
              onPositionChange={(position) => queuePosition(position)}
              onPlaybackEnd={() => void markComplete()}
              onError={setVideoError}
            />
            {videoError ? (
              <View style={{ marginTop: spacing.sm }}>
                <AppText
                  accessibilityRole="alert"
                  style={{ marginBottom: spacing.xs }}
                >
                  Video belum bisa diputar. Materi dan tombol lain tetap bisa
                  dipakai.
                </AppText>
                <Button
                  title="Coba lagi"
                  variant="secondary"
                  onPress={() => {
                    setVideoError(null);
                    setVideoAttempt((attempt) => attempt + 1);
                  }}
                />
              </View>
            ) : null}
            {unit.learning_objective ? (
              <Card style={{ marginBottom: 0, marginTop: spacing.lg }}>
                <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
                  Tujuan belajar
                </AppText>
                <AppText variant="body">{unit.learning_objective}</AppText>
              </Card>
            ) : null}
            <Card
              style={{
                marginBottom: 0,
                marginTop: spacing.md,
                padding: spacing.md,
              }}
            >
              <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
                Materi singkat
              </AppText>
              <UnitReadingContent
                horizontalInset={(spacing.lg + spacing.md) * 2}
                html={unit.reading_content}
                unitId={String(unit.id)}
              />
            </Card>
            <UnitReadingDownload
              unitId={unit.id}
              unitTitle={unit.title}
              moduleTitle={unit.module.title}
              learningObjective={unit.learning_objective}
              readingHtml={unit.reading_content}
              available={readingPdf?.available}
              reason={readingPdf?.reason}
            />
          </View>
        </ScrollView>

        {/* FR-L13, FR-L28, FR-L30, AC-17: bilah navigasi unit dan latihan kuis di bawah layar. */}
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
          {completionMessage ? (
            <AppText
              accessibilityRole="alert"
              variant="caption"
              style={{
                color: colors.success,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                marginBottom: spacing.xs,
              }}
            >
              {completionMessage}
            </AppText>
          ) : null}
          {completionError ? (
            <AppText
              accessibilityRole="alert"
              variant="caption"
              style={{
                color: colors.danger,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                marginBottom: spacing.xs,
              }}
            >
              {completionError}
            </AppText>
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                title={
                  hasQuizAttempt ? 'Kerjakan kuis ulang' : 'Kerjakan kuis'
                }
                variant="secondary"
                onPress={openUnitQuiz}
                style={{
                  marginBottom: 0,
                  paddingHorizontal: spacing.sm,
                }}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title={
                  isCompleted
                    ? activeCompletion?.next_unit
                      ? 'Unit berikutnya'
                      : 'Kembali ke modul'
                    : 'Tandai selesai'
                }
                loading={isCompleting}
                onPress={
                  isCompleted
                    ? activeCompletion?.next_unit
                      ? goToNextUnit
                      : goToModule
                    : markComplete
                }
                style={{ marginBottom: 0 }}
              />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
