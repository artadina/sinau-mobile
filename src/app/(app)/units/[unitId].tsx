import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  completeUnit,
  getUnit,
  updateUnitProgress,
  type UnitCompletion,
} from '../../../api/learning';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import {
  UnitVideoPlayer,
  type UnitVideoPlayerHandle,
} from '../../../components/UnitVideoPlayer';
import { UnitReadingContent } from '../../../components/UnitReadingContent';
import { UnitReadingDownload } from '../../../components/UnitReadingDownload';
import { StatusBadge } from '../../../components/StatusBadge';
import { useApiData } from '../../../hooks/useApiData';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { formatDuration } from '../../../utils/formatDuration';
import { parseReadingPdfAvailability } from '../../../utils/readingDownload';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function UnitScreen() {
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
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoAttempt, setVideoAttempt] = useState(0);
  const [currentPosition, setCurrentPosition] = useState<{
    unitId: string;
    seconds: number;
  } | null>(null);
  const [completion, setCompletion] = useState<UnitCompletion | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);
  const completionRequest = useRef<Promise<UnitCompletion> | null>(null);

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
    useCallback(
      () => () => {
        void pauseAndSave();
      },
      [pauseAndSave]
    )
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
        if (active) setCompletion(result);
      })
      .catch(() => {
        if (active) {
          setCompletionError(
            'Belum bisa memuat unit berikutnya. Materi tetap bisa dibaca.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [requestCompletion, state]);

  const markComplete = useCallback(async () => {
    if (isCompleting || !unitId) return;
    setIsCompleting(true);
    setCompletionError(null);
    setCompletionMessage(null);
    try {
      const result = await requestCompletion();
      setCompletion(result);
      setCompletionMessage('Unit berhasil ditandai selesai.');
    } catch (error) {
      setCompletionError(
        error instanceof Error
          ? error.message
          : 'Belum berhasil menandai unit selesai. Coba lagi.'
      );
    } finally {
      setIsCompleting(false);
    }
  }, [isCompleting, requestCompletion, unitId]);

  const goToModule = useCallback(() => {
    if (fromModule) {
      router.back();
      return;
    }
    if (moduleId) {
      router.replace({
        pathname: '/modules/[moduleId]',
        params: { moduleId },
      });
      return;
    }
    router.back();
  }, [fromModule, moduleId]);

  const goToNextUnit = useCallback(() => {
    if (!completion?.next_unit || !moduleId) {
      goToModule();
      return;
    }
    router.replace({
      pathname: '/units/[unitId]',
      params: {
        unitId: String(completion.next_unit.id),
        moduleId,
        ...(fromModule ? { fromModule: '1' } : {}),
      },
    });
  }, [completion, fromModule, goToModule, moduleId]);

  const isUnitComplete =
    state.status === 'ready' &&
    (state.data.is_completed || completion !== null);

  const openUnitQuiz = useCallback(() => {
    if (!unitId) return;
    router.push({
      pathname: '/units/[unitId]/quiz',
      params: {
        unitId,
        ...(moduleId ? { moduleId } : {}),
        fromUnit: '1',
        ...(fromModule ? { fromModule: '1' } : {}),
        isCompleted: isUnitComplete ? '1' : '0',
        ...(completion ? { nextUnitKnown: '1' } : {}),
        ...(completion?.next_unit
          ? { nextUnitId: String(completion.next_unit.id) }
          : {}),
      },
    });
  }, [completion, fromModule, isUnitComplete, moduleId, unitId]);

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    if (state.errorCode === 'pretest_required') {
      return (
        <ScreenContainer centered>
          <AppText variant="title" style={{ marginBottom: spacing.md }}>
            Materi terkunci
          </AppText>
          <AppText
            variant="body"
            style={{ marginBottom: spacing.md, textAlign: 'center' }}
          >
            Kerjakan pre-test dulu supaya materi terbuka.
          </AppText>
          <Button title="Kembali ke modul" onPress={goToModule} />
        </ScreenContainer>
      );
    }
    return (
      <ScreenContainer centered>
        <ErrorState message={state.message} onRetry={retry} />
      </ScreenContainer>
    );
  }

  const unit = state.data;
  const isCompleted = unit.is_completed || completion !== null;
  const readingPdf = parseReadingPdfAvailability(unit.reading_pdf);

  return (
    <ScreenContainer>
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
            Video belum bisa diputar. Materi dan tombol lain tetap bisa dipakai.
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
      <AppText variant="title" style={{ marginTop: spacing.lg }}>
        {unit.title}
      </AppText>
      {unit.learning_objective ? (
        <View style={{ marginTop: spacing.sm }}>
          <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
            Tujuan belajar
          </AppText>
          <AppText variant="body">{unit.learning_objective}</AppText>
        </View>
      ) : null}
      {unit.duration !== null ? (
        <AppText variant="caption" style={{ marginTop: spacing.sm }}>
          Durasi: {formatDuration(unit.duration)}
        </AppText>
      ) : null}
      {isCompleted ? (
        <View style={{ marginTop: spacing.sm }}>
          <StatusBadge status="selesai" />
        </View>
      ) : null}
      <View style={{ marginTop: spacing.xl }}>
        <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
          Materi singkat
        </AppText>
        <UnitReadingContent
          unitId={String(unit.id)}
          html={unit.reading_content}
        />
      </View>
      <UnitReadingDownload
        unitId={unit.id}
        available={readingPdf?.available}
        reason={readingPdf?.reason}
      />
      {completionMessage ? (
        <AppText
          accessibilityRole="alert"
          style={{ marginTop: spacing.md, color: colors.success }}
        >
          {completionMessage}
        </AppText>
      ) : null}
      {completionError ? (
        <AppText
          accessibilityRole="alert"
          style={{ marginTop: spacing.md, color: colors.danger }}
        >
          {completionError}
        </AppText>
      ) : null}
      {/* FR-L13, AC-17: server menentukan hasil selesai dan unit berikutnya. */}
      <View style={{ marginTop: spacing.xl }}>
        <Button
          title={
            isCompleted
              ? completion?.next_unit
                ? 'Unit berikutnya'
                : 'Kembali ke modul'
              : 'Tandai selesai'
          }
          loading={isCompleting}
          onPress={
            isCompleted
              ? completion?.next_unit
                ? goToNextUnit
                : goToModule
              : markComplete
          }
        />
        {!isCompleted ? (
          <Button
            title="Kembali ke modul"
            variant="secondary"
            onPress={goToModule}
          />
        ) : null}
        {/* FR-L28, FR-L30: latihan kuis tersedia tanpa menjadi syarat unit selesai. */}
        <Button
          title="Kerjakan kuis"
          variant="secondary"
          onPress={openUnitQuiz}
        />
      </View>
    </ScreenContainer>
  );
}
