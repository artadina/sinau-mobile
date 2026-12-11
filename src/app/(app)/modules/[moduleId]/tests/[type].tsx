import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  ScrollView,
  View,
} from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import {
  finishTest,
  getTestInfo,
  getTestResult,
  saveTestAnswers,
  startTest,
  type TestAnswer,
  type TestInfo,
  type TestQuestion,
  type TestResult,
  type TestType,
} from '../../../../../api/tests';
import { ApiError } from '../../../../../api/client';
import { getModuleHistory } from '../../../../../api/history';
import { getModuleDetail } from '../../../../../api/learning';
import { AppText } from '../../../../../components/AppText';
import { BadgeCelebrationModal } from '../../../../../components/BadgeCelebrationModal';
import { Button } from '../../../../../components/Button';
import { CertificateCard } from '../../../../../components/CertificateCard';
import { ConfirmDialog } from '../../../../../components/ConfirmDialog';
import { ErrorState } from '../../../../../components/ErrorState';
import { HtmlText } from '../../../../../components/HtmlText';
import { LoadingState } from '../../../../../components/LoadingState';
import { ProgressBar } from '../../../../../components/ProgressBar';
import { QuestionOption } from '../../../../../components/QuestionOption';
import { QuestionProgress } from '../../../../../components/QuestionProgress';
import { ResultItem } from '../../../../../components/ResultItem';
import { ScreenContainer } from '../../../../../components/ScreenContainer';
import { useApiData } from '../../../../../hooks/useApiData';
import {
  getPendingTestAnswers,
  removePendingTestAnswers,
  savePendingTestAnswers,
} from '../../../../../storage/testAnswers';
import { recordNewlyIssuedCertificates } from '../../../../../storage/seenCertificates';
import { colors } from '../../../../../theme/colors';
import { shadows } from '../../../../../theme/shadows';
import { spacing } from '../../../../../theme/spacing';

type TestScreenData = {
  info: TestInfo;
  result: TestResult | null;
};

type ActiveAttempt = {
  attemptId: number;
  questions: TestQuestion[];
  answers: Record<number, string[]>;
  currentIndex: number;
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function answerMap(source: Record<string, string[]>) {
  return Object.fromEntries(
    Object.entries(source).map(([questionId, keys]) => [
      Number(questionId),
      keys,
    ])
  );
}

function activePosition(questions: TestQuestion[], answers: Record<number, string[]>) {
  let latestAnswered = -1;
  questions.forEach((question, index) => {
    if ((answers[question.id] ?? []).length > 0) latestAnswered = index;
  });
  return Math.max(0, latestAnswered);
}

function preTestNotice(info: TestInfo) {
  const notice =
    info.pre_test_notice?.trim() ||
    'Ini hanya untuk mengetahui pemahaman awalmu, bukan penilaian.';
  return /[.!?]$/.test(notice) ? notice : `${notice}.`;
}

export default function TestScreen() {
  const params = useLocalSearchParams<{ moduleId?: string; type?: string }>();
  const moduleId = firstParam(params.moduleId);
  const rawType = firstParam(params.type);
  const type: TestType | null =
    rawType === 'pre' || rawType === 'post' ? rawType : null;

  const load = useCallback(async (): Promise<TestScreenData> => {
    if (!moduleId || !type) throw new Error('Tes tidak dapat ditemukan.');
    const info = await getTestInfo(moduleId, type);
    if (info.status !== 'selesai') return { info, result: null };
    let attemptId = info.attempt_id ?? null;
    if (attemptId === null) {
      const history = await getModuleHistory(moduleId);
      attemptId =
        type === 'pre'
          ? history.comparison.pre_attempt_id ??
            history.attempts.find((attempt) => attempt.type === 'pre')?.id ??
            null
          : history.comparison.post_attempt_id ??
            history.attempts.find((attempt) => attempt.type === 'post')?.id ??
            null;
    }
    if (attemptId === null) {
      throw new Error('Hasil tes belum tersedia. Silakan coba lagi.');
    }
    return {
      info,
      result: await getTestResult(attemptId),
    };
  }, [moduleId, type]);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  const [activeAttempt, setActiveAttempt] = useState<ActiveAttempt | null>(null);
  const [finishedResult, setFinishedResult] = useState<TestResult | null>(null);
  const [preTestAlreadyDone, setPreTestAlreadyDone] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'saved' | 'saving' | 'unsaved'>(
    'saved'
  );
  const [isStarting, setIsStarting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [showIncompleteDialog, setShowIncompleteDialog] = useState(false);
  const [moduleRefreshError, setModuleRefreshError] = useState<string | null>(
    null
  );
  const [firstUnitId, setFirstUnitId] = useState<number | null>(null);
  const [isOpeningFirstUnit, setIsOpeningFirstUnit] = useState(false);
  const pendingAnswers = useRef<Map<number, string[]>>(new Map());
  const attemptIdRef = useRef<number | null>(null);
  const flushPromise = useRef<Promise<void> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishInProgress = useRef(false);
  const pendingStorageWrite = useRef<Promise<void>>(Promise.resolve());
  const flushPendingAnswersRef = useRef<() => Promise<void>>(async () => undefined);
  const [hideLoadedResult, setHideLoadedResult] = useState(false);

  const scheduleRetry = useCallback(() => {
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = setTimeout(() => {
      retryTimer.current = null;
      void flushPendingAnswersRef.current().catch(() => undefined);
    }, 5000);
  }, []);

  const flushPendingAnswers = useCallback((): Promise<void> => {
    if (flushPromise.current) return flushPromise.current;
    const attemptId = attemptIdRef.current;
    if (attemptId === null || pendingAnswers.current.size === 0) {
      return Promise.resolve();
    }

    setSyncStatus('saving');
    const operation = (async () => {
      try {
        while (pendingAnswers.current.size > 0) {
          const batch: TestAnswer[] = Array.from(
            pendingAnswers.current,
            ([question_id, selected_keys]) => ({ question_id, selected_keys })
          );
          await saveTestAnswers(attemptId, batch);
          for (const answer of batch) {
            const latest = pendingAnswers.current.get(answer.question_id);
            if (JSON.stringify(latest) === JSON.stringify(answer.selected_keys)) {
              pendingAnswers.current.delete(answer.question_id);
            }
          }
          await removePendingTestAnswers(attemptId, batch);
        }
        setSyncStatus('saved');
        setSyncError(null);
      } catch {
        setSyncStatus('unsaved');
        setSyncError('Jawaban belum tersimpan. Kami akan mencoba lagi.');
        scheduleRetry();
        throw new Error('Jawaban tes belum berhasil disimpan.');
      }
    })();
    flushPromise.current = operation;
    void operation.then(
      () => {
        if (flushPromise.current === operation) flushPromise.current = null;
      },
      () => {
        if (flushPromise.current === operation) flushPromise.current = null;
      }
    );
    return operation;
  }, [scheduleRetry]);

  useEffect(() => {
    flushPendingAnswersRef.current = flushPendingAnswers;
  }, [flushPendingAnswers]);

  const queueAnswer = useCallback(
    (answer: TestAnswer) => {
      const attemptId = attemptIdRef.current;
      if (attemptId === null) return;
      pendingAnswers.current.set(answer.question_id, answer.selected_keys);
      setSyncStatus('unsaved');
      setSyncError(null);
      pendingStorageWrite.current = pendingStorageWrite.current
        .catch(() => undefined)
        .then(() => savePendingTestAnswers(attemptId, [answer]));
      void pendingStorageWrite.current
        .then(() => flushPendingAnswers())
        .catch(() => {
          setSyncStatus('unsaved');
          setSyncError('Jawaban belum tersimpan. Kami akan mencoba lagi.');
          scheduleRetry();
        });
    },
    [flushPendingAnswers, scheduleRetry]
  );

  const startAttempt = useCallback(async () => {
    if (!moduleId || !type || isStarting) return;
    setIsStarting(true);
    setStartError(null);
    try {
      const response = await startTest(moduleId, type);
      const attempt = response.data;
      if (attempt.questions.length === 0) {
        setStartError('Soal untuk tes ini belum tersedia. Silakan coba lagi.');
        return;
      }
      attemptIdRef.current = attempt.attempt_id;
      const restored = answerMap(attempt.answers);
      const localPending = await getPendingTestAnswers(attempt.attempt_id);
      for (const answer of localPending) {
        restored[answer.question_id] = answer.selected_keys;
        pendingAnswers.current.set(answer.question_id, answer.selected_keys);
      }
      setActiveAttempt({
        attemptId: attempt.attempt_id,
        questions: attempt.questions,
        answers: restored,
        currentIndex: activePosition(attempt.questions, restored),
      });
      setFinishedResult(null);
      setHideLoadedResult(true);
      if (localPending.length > 0) {
        setSyncStatus('unsaved');
        void flushPendingAnswers().catch(() => undefined);
      } else {
        setSyncStatus('saved');
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === 'pretest_already_done') {
        setPreTestAlreadyDone(true);
        setStartError('Pre-test ini sudah selesai. Hasilnya akan ditampilkan.');
        retry();
      } else if (error instanceof ApiError && error.code === 'post_test_locked') {
        setStartError('Post-test masih terkunci. Periksa kembali unit yang tersisa.');
        retry();
      } else if (
        error instanceof ApiError &&
        error.code === 'insufficient_questions'
      ) {
        setStartError(
          'Soal untuk tes ini belum cukup tersedia. Silakan coba lagi nanti.'
        );
      } else {
        setStartError('Belum bisa memulai tes. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      setIsStarting(false);
    }
  }, [flushPendingAnswers, isStarting, moduleId, retry, type]);

  const leaveToModule = useCallback(async () => {
    setShowLeaveDialog(false);
    if (activeAttempt) {
      try {
        await pendingStorageWrite.current;
      } catch {
        if (pendingAnswers.current.size > 0) {
          setSyncStatus('unsaved');
          setSyncError(
            'Jawaban belum tersimpan. Tunggu sebentar, lalu coba keluar lagi.'
          );
          setShowLeaveDialog(true);
          return;
        }
      }
    }
    router.back();
  }, [activeAttempt]);

  useFocusEffect(
    useCallback(() => {
      if (!activeAttempt || finishedResult) return undefined;
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (isFinishing || showLeaveDialog || showIncompleteDialog) return true;
          setShowLeaveDialog(true);
          return true;
        }
      );
      return () => subscription.remove();
    }, [
      activeAttempt,
      finishedResult,
      isFinishing,
      showIncompleteDialog,
      showLeaveDialog,
    ])
  );

  useEffect(() => {
    if (!activeAttempt || finishedResult) return undefined;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void flushPendingAnswers().catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, [activeAttempt, finishedResult, flushPendingAnswers]);

  useEffect(
    () => () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    },
    []
  );

  const refreshModuleAfterFinish = useCallback(async () => {
    if (!moduleId) return;
    setModuleRefreshError(null);
    try {
      const module = await getModuleDetail(moduleId);
      const firstUnit = [...module.units].sort(
        (left, right) => left.sequence_order - right.sequence_order
      )[0];
      setFirstUnitId(firstUnit?.id ?? null);
    } catch {
      setModuleRefreshError(
        'Progres modul belum bisa diperbarui. Silakan coba lagi.'
      );
    }
  }, [moduleId]);

  const completeTest = useCallback(async () => {
    const attemptId = attemptIdRef.current;
    if (attemptId === null || finishInProgress.current) return;
    finishInProgress.current = true;
    setIsFinishing(true);
    setFinishError(null);
    try {
      await pendingStorageWrite.current.catch(() => undefined);
      await flushPendingAnswers();
      if (pendingAnswers.current.size > 0) {
        throw new Error('Jawaban tes belum berhasil disimpan.');
      }
      const response = await finishTest(attemptId);
      setFinishedResult(response.data);
      if (
        response.data.type === 'post' &&
        (response.data.certificates?.module || response.data.certificates?.milestone)
      ) {
        void recordNewlyIssuedCertificates([
          response.data.certificates?.module,
          response.data.certificates?.milestone,
        ]).catch(() => undefined);
      }
      // FR-L21, FR-L27, AC-28: award data is only displayed when returned by the server.
      if (
        response.data.type === 'post' &&
        (response.data.badge ||
          response.data.certificates?.module ||
          response.data.certificates?.milestone)
      ) {
        setShowCompletionDialog(true);
      }
      setActiveAttempt(null);
      await refreshModuleAfterFinish();
    } catch {
      setFinishError(
        'Jawabanmu tetap aman. Belum bisa menyelesaikan tes. Silakan coba lagi.'
      );
    } finally {
      finishInProgress.current = false;
      setIsFinishing(false);
      setShowIncompleteDialog(false);
    }
  }, [flushPendingAnswers, refreshModuleAfterFinish]);

  const selectOption = useCallback(
    (question: TestQuestion, key: string) => {
      if (!activeAttempt) return;
      const current = activeAttempt.answers[question.id] ?? [];
      const selected =
        question.question_format === 'checkbox'
          ? current.includes(key)
            ? current.filter((value) => value !== key)
            : [...current, key]
          : [key];
      const nextAnswers = { ...activeAttempt.answers, [question.id]: selected };
      setFinishError(null);
      setActiveAttempt({ ...activeAttempt, answers: nextAnswers });
      queueAnswer({ question_id: question.id, selected_keys: selected });
    },
    [activeAttempt, queueAnswer]
  );

  const goToFirstUnit = useCallback(async () => {
    if (!moduleId) return;
    setIsOpeningFirstUnit(true);
    setModuleRefreshError(null);
    try {
      let unitId = firstUnitId;
      if (unitId === null) {
        const module = await getModuleDetail(moduleId);
        const firstUnit = [...module.units].sort(
          (left, right) => left.sequence_order - right.sequence_order
        )[0];
        unitId = firstUnit?.id ?? null;
        setFirstUnitId(unitId);
      }
      if (unitId === null) {
        setModuleRefreshError('Unit belajar belum tersedia untuk modul ini.');
        return;
      }
      router.replace({
        pathname: '/units/[unitId]',
        params: {
          unitId: String(unitId),
          moduleId,
        },
      });
    } catch {
      setModuleRefreshError(
        'Belum bisa membuka unit pertama. Silakan coba lagi.'
      );
    } finally {
      setIsOpeningFirstUnit(false);
    }
  }, [firstUnitId, moduleId]);

  const repeatPostTest = useCallback(() => {
    setFinishedResult(null);
    setHideLoadedResult(true);
    setActiveAttempt(null);
    setStartError(null);
    attemptIdRef.current = null;
    pendingAnswers.current.clear();
    void startAttempt();
  }, [startAttempt]);

  const openHistory = useCallback(() => {
    if (!moduleId) return;
    router.push({
      pathname: '/history/[moduleId]',
      params: { moduleId },
    });
  }, [moduleId]);

  if (state.status === 'loading' && !activeAttempt && !finishedResult) {
    return (
      <ScreenContainer centered>
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (state.status === 'error' && !activeAttempt && !finishedResult) {
    return (
      <ScreenContainer centered>
        <ErrorState message={state.message} onRetry={retry} />
        <Button
          title="Kembali ke modul"
          variant="secondary"
          onPress={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  if (!type || !moduleId) {
    return (
      <ScreenContainer centered>
        <ErrorState
          message="Tes tidak dapat ditemukan. Kembali ke modul dan coba lagi."
          onRetry={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const result =
    finishedResult ??
    (state.status === 'ready' && !hideLoadedResult
      ? state.data.result
      : null);
  if (result) {
    // AC-28: display only new awards returned by the post-test finish response.
    const newBadge =
      finishedResult?.type === 'post' ? finishedResult.badge : null;
    const newCertificates =
      finishedResult?.type === 'post'
        ? finishedResult.certificates
        : undefined;
    const hasNewAchievement = Boolean(
      newBadge || newCertificates?.module || newCertificates?.milestone
    );

    return (
      <ScreenContainer>
        {hasNewAchievement ? (
          <BadgeCelebrationModal
            badge={newBadge}
            certificates={newCertificates}
            onClose={() => setShowCompletionDialog(false)}
            visible={showCompletionDialog}
          />
        ) : null}
        <AppText variant="title" style={{ marginBottom: spacing.md }}>
          Hasil {result.type === 'pre' ? 'pre-test' : 'post-test'}
        </AppText>
        {newBadge ? (
          <View
            accessibilityLabel={`Lencana baru diraih: ${newBadge.module.title}`}
            style={{
              alignItems: 'center',
              backgroundColor: colors.goldSoft,
              borderColor: colors.gold,
              borderRadius: spacing.cardRadius + 4,
              borderWidth: 1.5,
              flexDirection: 'row',
              gap: spacing.md,
              marginBottom: spacing.md,
              padding: spacing.lg,
              ...shadows.card,
            }}
          >
            <View
              style={{
                alignItems: 'center',
                backgroundColor: colors.headerDark,
                borderColor: colors.goldRing,
                borderRadius: 28,
                borderWidth: 4,
                height: 56,
                justifyContent: 'center',
                width: 56,
              }}
            >
              <SymbolView
                name={{
                  ios: 'rosette',
                  android: 'workspace_premium',
                  web: 'workspace_premium',
                }}
                size={24}
                tintColor={colors.goldBadgeBg}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: colors.goldBadgeBg,
                  borderRadius: spacing.pillRadius,
                  marginBottom: spacing.xxs,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 2,
                }}
              >
                <AppText
                  variant="caption"
                  style={{
                    color: colors.headerDark,
                    fontFamily: 'PlusJakartaSans_700Bold',
                    fontSize: 11,
                    letterSpacing: 0.6,
                    lineHeight: 15,
                    textTransform: 'uppercase',
                  }}
                >
                  Lencana baru diraih
                </AppText>
              </View>
              <AppText
                variant="heading"
                style={{
                  color: colors.headerDark,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 18,
                  lineHeight: 24,
                }}
              >
                {newBadge.module.title}
              </AppText>
              <AppText
                variant="caption"
                style={{
                  color: colors.warning,
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                Lencana penyelesaian modul ditambahkan ke koleksimu
              </AppText>
            </View>
          </View>
        ) : null}
        <View
          style={{
            backgroundColor: colors.headerDark,
            backgroundImage: colors.headerGradient,
            borderRadius: spacing.cardRadius + 4,
            marginBottom: spacing.lg,
            padding: spacing.lg,
            ...shadows.floatingBar,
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
                color: colors.primaryMutedText,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 11,
                letterSpacing: 0.8,
                lineHeight: 15,
                textTransform: 'uppercase',
              }}
            >
              {result.type === 'pre' ? 'Skor pre-test' : 'Skor post-test'}
            </AppText>
            {result.type === 'post' ? (
              <View
                style={{
                  backgroundColor: colors.glassFillLight,
                  borderRadius: spacing.pillRadius,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 2,
                }}
              >
                <AppText
                  variant="caption"
                  style={{
                    color: colors.surface,
                    fontFamily: 'PlusJakartaSans_600SemiBold',
                    fontSize: 12,
                    lineHeight: 16,
                  }}
                >
                  Evaluasi akhir
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText
            variant="title"
            style={{
              color: colors.surface,
              fontSize: 40,
              lineHeight: 46,
              marginBottom: spacing.sm,
            }}
          >
            {result.score}%
          </AppText>
          <ProgressBar
            fillColor={colors.amberProgress}
            label={`Skor ${result.type === 'pre' ? 'pre-test' : 'post-test'} ${result.score}%`}
            progress={result.score}
            trackColor={colors.trackOnDark}
          />
          <AppText
            variant="body"
            style={{
              color: colors.primarySoft,
              marginTop: spacing.md,
            }}
          >
            {result.appreciation}
          </AppText>
        </View>
        {(result.results ?? []).map((item) => (
          <ResultItem key={item.question_id} item={item} />
        ))}
        {newCertificates?.module ? (
          <CertificateCard
            certificate={newCertificates.module}
            fallbackTitle="Sertifikat penyelesaian modul"
            onPress={
              newCertificates.module.id === undefined
                ? undefined
                : () =>
                    router.push({
                      pathname: '/certificates/[certificateId]',
                      params: {
                        certificateId: String(newCertificates.module?.id),
                      },
                    })
            }
          />
        ) : null}
        {newCertificates?.milestone ? (
          <CertificateCard
            certificate={newCertificates.milestone}
            fallbackTitle="Sertifikat milestone"
            isMilestoneNew
            onPress={
              newCertificates.milestone.id === undefined
                ? undefined
                : () =>
                    router.push({
                      pathname: '/certificates/[certificateId]',
                      params: {
                        certificateId: String(newCertificates.milestone?.id),
                      },
                    })
            }
          />
        ) : null}
        {newBadge ? (
          <Button title="Lihat riwayat" onPress={openHistory} />
        ) : result.type === 'pre' ? (
          <>
            <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
              Materi sudah terbuka. Mulai belajar unit pertama.
            </AppText>
            <Button
              title="Mulai belajar unit pertama"
              loading={isOpeningFirstUnit}
              onPress={goToFirstUnit}
            />
          </>
        ) : (
          <>
            <Button
              title="Ulangi post-test"
              variant="secondary"
              onPress={repeatPostTest}
            />
            <Button
              title="Lihat riwayat"
              variant="secondary"
              onPress={openHistory}
            />
            <Button
              title="Kembali ke modul"
              variant="secondary"
              onPress={leaveToModule}
            />
          </>
        )}
        {moduleRefreshError ? (
          <AppText
            accessibilityRole="alert"
            style={{ color: colors.danger, marginBottom: spacing.sm }}
          >
            {moduleRefreshError}
          </AppText>
        ) : null}
        {newCertificates?.module || newCertificates?.milestone ? (
          <Button
            title="Lihat Pencapaian"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/(app)/(tabs)/achievements',
                params: { tab: 'certificates' },
              })
            }
          />
        ) : null}
        {result.type === 'pre' && moduleRefreshError ? (
          <Button
            title="Coba lagi"
            variant="secondary"
            onPress={() => void refreshModuleAfterFinish()}
          />
        ) : null}
        {!newBadge && result.type === 'pre' ? (
          <>
            <Button
              title="Lihat riwayat"
              variant="secondary"
              onPress={openHistory}
            />
            <Button
              title="Kembali ke modul"
              variant="secondary"
              onPress={leaveToModule}
            />
          </>
        ) : null}
      </ScreenContainer>
    );
  }

  if (activeAttempt) {
    const question = activeAttempt.questions[activeAttempt.currentIndex];
    const unanswered = activeAttempt.questions.filter(
      (item) => (activeAttempt.answers[item.id] ?? []).length === 0
    ).length;
    const isLastQuestion =
      activeAttempt.currentIndex === activeAttempt.questions.length - 1;

    return (
      <ScreenContainer
        scroll={false}
        contentContainerStyle={{ paddingBottom: spacing.sm }}
      >
        <View style={{ flex: 1 }}>
          <Button
            title="Kembali"
            variant="text"
            disabled={isFinishing}
            onPress={() => setShowLeaveDialog(true)}
          />
          <QuestionProgress
            current={activeAttempt.currentIndex + 1}
            total={activeAttempt.questions.length}
          />
          <ScrollView
            contentContainerStyle={{ paddingBottom: spacing.md }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={{ flex: 1 }}
          >
            <HtmlText
              variant="question"
              html={question.question_text}
              horizontalInset={spacing.lg * 2}
              style={{ marginBottom: spacing.lg }}
            />
            {question.question_format === 'checkbox' ? (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.primarySoft,
                  borderColor: colors.primaryBorder,
                  borderRadius: spacing.inputRadius,
                  borderWidth: spacing.hairline,
                  flexDirection: 'row',
                  gap: spacing.xs,
                  marginBottom: spacing.md,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                }}
              >
                <SymbolView
                  name={{
                    ios: 'checkmark.square.fill',
                    android: 'check_box',
                    web: 'check_box',
                  }}
                  size={18}
                  tintColor={colors.primary}
                />
                <AppText
                  variant="caption"
                  style={{
                    color: colors.primary,
                    flex: 1,
                    fontFamily: 'PlusJakartaSans_600SemiBold',
                    fontSize: 14,
                    lineHeight: 19,
                  }}
                >
                  Pilih semua jawaban yang sesuai (bisa lebih dari satu).
                </AppText>
              </View>
            ) : null}
            {Object.entries(question.options).map(([letter, label]) => (
              <QuestionOption
                key={letter}
                letter={letter}
                label={label}
                selected={(activeAttempt.answers[question.id] ?? []).includes(
                  letter
                )}
                multiSelect={question.question_format === 'checkbox'}
                disabled={isFinishing}
                onPress={() => selectOption(question, letter)}
              />
            ))}
          </ScrollView>
          <View style={{ paddingTop: spacing.sm }}>
            <AppText
              accessibilityLiveRegion="polite"
              variant="caption"
              style={{
                color: syncStatus === 'unsaved' ? colors.warning : colors.success,
                marginBottom: spacing.xs,
              }}
            >
              {syncStatus === 'saving'
                ? 'Menyimpan...'
                : syncStatus === 'unsaved'
                  ? 'Belum tersimpan'
                  : 'Tersimpan'}
            </AppText>
            {syncError ? (
              <AppText
                accessibilityRole="alert"
                variant="caption"
                style={{ color: colors.warning, marginBottom: spacing.xs }}
              >
                {syncError}
              </AppText>
            ) : null}
            {finishError ? (
              <AppText
                accessibilityRole="alert"
                variant="body"
                style={{ color: colors.danger, marginBottom: spacing.xs }}
              >
                {finishError}
              </AppText>
            ) : null}
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button
                  title="Sebelumnya"
                  variant="secondary"
                  disabled={activeAttempt.currentIndex === 0 || isFinishing}
                  onPress={() =>
                    setActiveAttempt({
                      ...activeAttempt,
                      currentIndex: activeAttempt.currentIndex - 1,
                    })
                  }
                />
              </View>
              <View style={{ flex: 1 }}>
                {isLastQuestion ? (
                  <Button
                    title={finishError ? 'Coba lagi' : 'Selesai'}
                    loading={isFinishing}
                    onPress={() => {
                      if (unanswered > 0 && !finishError) {
                        setShowIncompleteDialog(true);
                      } else {
                        void completeTest();
                      }
                    }}
                  />
                ) : (
                  <Button
                    title="Berikutnya"
                    onPress={() =>
                      setActiveAttempt({
                        ...activeAttempt,
                        currentIndex: activeAttempt.currentIndex + 1,
                      })
                    }
                  />
                )}
              </View>
            </View>
          </View>
        </View>
        <ConfirmDialog
          visible={showLeaveDialog}
          title="Keluar dari tes?"
          message="Jawabanmu tersimpan. Kamu bisa melanjutkan nanti."
          primaryLabel="Tetap di sini"
          secondaryLabel="Keluar"
          onPrimary={() => setShowLeaveDialog(false)}
          onSecondary={leaveToModule}
        />
        <ConfirmDialog
          visible={showIncompleteDialog}
          title="Masih ada soal kosong"
          message={`Masih ada ${unanswered} soal belum dijawab. Tetap selesai?`}
          primaryLabel="Kembali ke soal"
          secondaryLabel="Tetap selesai"
          onPrimary={() => setShowIncompleteDialog(false)}
          onSecondary={() => void completeTest()}
        />
      </ScreenContainer>
    );
  }

  if (state.status !== 'ready') {
    return (
      <ScreenContainer centered>
        <LoadingState />
      </ScreenContainer>
    );
  }

  const info = state.data.info;
  const isLocked = info.locked || info.status === 'terkunci';
  if (
    type === 'pre' &&
    preTestAlreadyDone &&
    info.status !== 'selesai'
  ) {
    return (
      <ScreenContainer centered>
        <AppText variant="body" style={{ marginBottom: spacing.md }}>
          Pre-test ini sudah diselesaikan. Hasilnya belum bisa dimuat.
        </AppText>
        <Button title="Coba lagi" onPress={retry} />
      </ScreenContainer>
    );
  }
  return (
    <ScreenContainer centered>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        {info.title}
      </AppText>
      <AppText variant="body" style={{ marginBottom: spacing.xs }}>
        {info.question_count} soal
      </AppText>
      <AppText variant="caption" style={{ marginBottom: spacing.lg }}>
        Perkiraan waktu: {info.estimated_minutes} menit
      </AppText>
      {type === 'pre' ? (
        <AppText variant="body" style={{ marginBottom: spacing.lg }}>
          {preTestNotice(info)}
        </AppText>
      ) : null}
      {isLocked ? (
        <>
          <AppText variant="body" style={{ marginBottom: spacing.xs }}>
            {info.message ?? 'Tes ini belum bisa dibuka.'}
          </AppText>
          {info.remaining_active_units !== undefined ? (
            <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
              Unit yang masih tersisa: {info.remaining_active_units}.
            </AppText>
          ) : null}
          {info.hint ? (
            <AppText variant="caption" style={{ marginBottom: spacing.md }}>
              {info.hint}
            </AppText>
          ) : null}
          <Button title="Kembali ke modul" onPress={leaveToModule} />
        </>
      ) : (
        <>
          {startError ? (
            <AppText
              accessibilityRole="alert"
              variant="body"
              style={{ color: colors.danger, marginBottom: spacing.md }}
            >
              {startError}
            </AppText>
          ) : null}
          <Button
            title={
              startError
                ? 'Coba lagi'
                : info.status === 'sedang_berjalan'
                  ? 'Lanjutkan'
                  : 'Mulai'
            }
            loading={isStarting}
            onPress={() => void startAttempt()}
          />
          <Button
            title="Kembali ke modul"
            variant="secondary"
            onPress={leaveToModule}
          />
        </>
      )}
    </ScreenContainer>
  );
}
