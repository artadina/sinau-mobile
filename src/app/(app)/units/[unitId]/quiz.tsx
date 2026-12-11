import { useCallback, useRef, useState } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ApiError } from '../../../../api/client';
import {
  getUnitQuiz,
  submitUnitQuiz,
  type UnitQuizAnswer,
  type UnitQuizQuestion,
  type UnitQuizResult,
} from '../../../../api/unitQuiz';
import { AppText } from '../../../../components/AppText';
import { Button } from '../../../../components/Button';
import { ConfirmDialog } from '../../../../components/ConfirmDialog';
import { ErrorState } from '../../../../components/ErrorState';
import { HtmlText } from '../../../../components/HtmlText';
import { LoadingState } from '../../../../components/LoadingState';
import { QuestionOption } from '../../../../components/QuestionOption';
import { QuestionProgress } from '../../../../components/QuestionProgress';
import { ProgressBar } from '../../../../components/ProgressBar';
import { ResultItem } from '../../../../components/ResultItem';
import { ScreenContainer } from '../../../../components/ScreenContainer';
import { useApiData } from '../../../../hooks/useApiData';
import { useAuth } from '../../../../auth/AuthProvider';
import { markUnitQuizCompleted } from '../../../../storage/unitQuizHistory';
import { colors } from '../../../../theme/colors';
import { shadows } from '../../../../theme/shadows';
import { spacing } from '../../../../theme/spacing';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function UnitQuizScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    unitId?: string;
    moduleId?: string;
    fromUnit?: string;
    fromModule?: string;
    isCompleted?: string;
    nextUnitKnown?: string;
    nextUnitId?: string;
  }>();
  const unitId = firstParam(params.unitId);
  const moduleId = firstParam(params.moduleId);
  const fromUnit = firstParam(params.fromUnit) === '1';
  const fromModule = firstParam(params.fromModule) === '1';
  const isCompleted = firstParam(params.isCompleted) === '1';
  const nextUnitKnown = firstParam(params.nextUnitKnown) === '1';
  const nextUnitId = firstParam(params.nextUnitId);

  const load = useCallback(async () => {
    if (!unitId) throw new Error('Kuis tidak dapat ditemukan.');
    try {
      return await getUnitQuiz(unitId);
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        const message =
          error.code === 'consent_required'
            ? 'Persetujuan data diperlukan sebelum kuis dapat dibuka.'
            : 'Kuis belum terbuka. Pastikan pre-test modul sudah selesai.';
        throw new ApiError(message, error.status, undefined, error.code);
      }
      if (error instanceof ApiError && error.status === 404) {
        throw new ApiError(
          'Kuis ini belum tersedia. Kembali ke materi dan coba lagi nanti.',
          error.status,
          undefined,
          error.code
        );
      }
      if (
        error instanceof ApiError &&
        error.code === 'invalid_quiz_question_count'
      ) {
        throw new ApiError(
          'Kuis ini belum dapat dimuat. Silakan coba lagi nanti.',
          error.status,
          undefined,
          error.code
        );
      }
      throw error;
    }
  }, [unitId]);
  const { state, retry } = useApiData(load);

  // FR-L28: jawaban hanya hidup di layar ini sampai satu pengiriman selesai.
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState<UnitQuizResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [showIncompleteDialog, setShowIncompleteDialog] = useState(false);
  const submitInProgress = useRef(false);

  const leaveQuiz = useCallback(() => {
    setShowLeaveDialog(false);
    if (fromUnit) {
      router.back();
    } else if (moduleId) {
      router.replace({
        pathname: '/modules/[moduleId]',
        params: { moduleId },
      });
    } else {
      router.back();
    }
  }, [fromUnit, moduleId]);

  useFocusEffect(
    useCallback(() => {
      if (
        state.status !== 'ready' ||
        result ||
        state.data.questions.length === 0
      ) {
        return undefined;
      }
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (isSubmitting || showLeaveDialog || showIncompleteDialog) {
            return true;
          }
          setShowLeaveDialog(true);
          return true;
        }
      );
      return () => subscription.remove();
    }, [isSubmitting, result, showIncompleteDialog, showLeaveDialog, state])
  );

  const submitQuiz = useCallback(async () => {
    if (
      !unitId ||
      state.status !== 'ready' ||
      isSubmitting ||
      submitInProgress.current
    ) {
      return;
    }
    submitInProgress.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    setShowIncompleteDialog(false);
    const submittedAnswers: UnitQuizAnswer[] = state.data.questions.map(
      (question) => ({
        question_id: question.id,
        selected_keys: answers[question.id] ?? [],
      })
    );
    try {
      const response = await submitUnitQuiz(unitId, submittedAnswers);
      setResult(response.data);
      if (user?.id) {
        void markUnitQuizCompleted(user.id, Number(unitId)).catch(
          () => undefined
        );
      }
    } catch {
      setSubmitError(
        'Jawabanmu masih ada di layar ini. Belum bisa mengirim kuis; periksa koneksi lalu coba lagi.'
      );
    } finally {
      submitInProgress.current = false;
      setIsSubmitting(false);
    }
  }, [answers, isSubmitting, state, unitId, user]);

  const selectOption = useCallback(
    (
      questionId: number,
      questionFormat: UnitQuizQuestion['question_format'],
      key: string
    ) => {
      if (isSubmitting) return;
      setSubmitError(null);
      setAnswers((current) => {
        const selected = current[questionId] ?? [];
        const next =
          questionFormat === 'checkbox'
            ? selected.includes(key)
              ? selected.filter((item) => item !== key)
              : [...selected, key]
            : [key];
        return { ...current, [questionId]: next };
      });
    },
    [isSubmitting]
  );

  const repeatQuiz = useCallback(() => {
    setAnswers({});
    setCurrentIndex(0);
    setResult(null);
    setSubmitError(null);
    submitInProgress.current = false;
    retry();
  }, [retry]);

  const goToModule = useCallback(() => {
    if (moduleId) {
      router.dismissTo({
        pathname: '/modules/[moduleId]',
        params: { moduleId },
      });
    } else {
      router.back();
    }
  }, [moduleId]);

  const openNextUnit = useCallback(() => {
    if (!moduleId || !nextUnitId) {
      goToModule();
      return;
    }
    router.replace({
      pathname: '/units/[unitId]',
      params: {
        unitId: nextUnitId,
        moduleId,
        ...(fromModule ? { fromModule: '1' } : {}),
      },
    });
  }, [fromModule, goToModule, moduleId, nextUnitId]);

  const returnToMaterial = useCallback(() => {
    if (fromUnit && router.canGoBack()) {
      router.back();
      return;
    }
    if (!unitId) {
      goToModule();
      return;
    }
    router.replace({
      pathname: '/units/[unitId]',
      params: {
        unitId,
        ...(moduleId ? { moduleId } : {}),
        ...(fromModule ? { fromModule: '1' } : {}),
      },
    });
  }, [fromModule, fromUnit, goToModule, moduleId, unitId]);

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState message="Memuat kuis unit..." />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState message={state.message} onRetry={retry} />
        <Button
          title="Kembali ke materi"
          variant="secondary"
          onPress={returnToMaterial}
        />
      </ScreenContainer>
    );
  }

  const quiz = state.data;
  if (quiz.questions.length === 0) {
    return (
      <ScreenContainer centered>
        <ErrorState
          message="Soal kuis belum tersedia. Silakan coba lagi nanti."
          onRetry={retry}
        />
        <Button
          title="Kembali ke materi"
          variant="secondary"
          onPress={returnToMaterial}
        />
      </ScreenContainer>
    );
  }

  if (result) {
    return (
      <ScreenContainer>
        <AppText variant="title" style={{ marginBottom: spacing.md }}>
          Hasil kuis unit
        </AppText>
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
              marginBottom: spacing.sm,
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
              Skor kuis unit
            </AppText>
            <View
              style={{
                backgroundColor: result.satisfactory
                  ? colors.successSoft
                  : colors.goldBadgeBg,
                borderRadius: spacing.pillRadius,
                paddingHorizontal: spacing.sm,
                paddingVertical: 3,
              }}
            >
              <AppText
                variant="caption"
                style={{
                  color: result.satisfactory
                    ? colors.success
                    : colors.headerDark,
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 12,
                  lineHeight: 16,
                }}
              >
                {result.satisfactory ? 'Memuaskan' : 'Perlu diulang'}
              </AppText>
            </View>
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
            fillColor={
              result.satisfactory
                ? colors.successBorder
                : colors.amberProgress
            }
            label={`Skor kuis unit ${result.score}%`}
            progress={result.score}
            trackColor={colors.trackOnDark}
          />
          <AppText
            variant="body"
            style={{
              color: colors.surface,
              marginTop: spacing.md,
            }}
          >
            Terima kasih sudah mengerjakan latihan ini. Setiap soal membantu
            kita belajar.
          </AppText>
          <AppText
            variant="caption"
            style={{
              color: colors.primaryMutedText,
              fontSize: 13,
              lineHeight: 18,
              marginTop: spacing.xs,
            }}
          >
            Kuis ini adalah latihan dan tidak mempengaruhi nilai pre-test atau
            post-test.
          </AppText>
        </View>
        {result.results.map((item) => (
          <ResultItem
            key={item.question_id}
            item={item}
            incorrectLabel="× Salah, bisa dipelajari lagi"
          />
        ))}
        {!result.satisfactory ? (
          <>
            <AppText variant="body" style={{ marginBottom: spacing.md }}>
              {result.hint}
            </AppText>
            <Button title="Pelajari lagi" onPress={returnToMaterial} />
            <Button
              title="Ulangi kuis"
              variant="secondary"
              onPress={repeatQuiz}
              style={{
                borderColor: colors.primary,
                borderWidth: 1.5,
              }}
            />
          </>
        ) : (
          <>
            <AppText variant="body" style={{ marginBottom: spacing.md }}>
              Kamu bisa melanjutkan belajar. Kuis boleh diulang kapan saja.
            </AppText>
            {isCompleted ? (
              <Button
                title={
                  nextUnitId || !nextUnitKnown
                    ? 'Unit berikutnya'
                    : 'Kembali ke modul'
                }
                onPress={openNextUnit}
              />
            ) : (
              <>
                <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                  Kembali ke materi untuk menandai unit selesai.
                </AppText>
                <Button title="Tandai selesai" onPress={returnToMaterial} />
              </>
            )}
            <Button
              title="Ulangi kuis"
              variant="secondary"
              onPress={repeatQuiz}
              style={{
                borderColor: colors.primary,
                borderWidth: 1.5,
              }}
            />
          </>
        )}
      </ScreenContainer>
    );
  }

  const question = quiz.questions[currentIndex];
  const unanswered = quiz.questions.filter(
    (item) => (answers[item.id] ?? []).length === 0
  ).length;
  const isLastQuestion = currentIndex === quiz.questions.length - 1;

  return (
    <ScreenContainer
      scroll={false}
      contentContainerStyle={{ paddingBottom: spacing.sm }}
    >
      <View style={{ flex: 1 }}>
        <Button
          title="Kembali"
          variant="text"
          disabled={isSubmitting}
          onPress={() => setShowLeaveDialog(true)}
        />
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          {quiz.title}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: spacing.md }}>
          Latihan unit. Tidak mempengaruhi nilai tes.
        </AppText>
        <QuestionProgress current={currentIndex + 1} total={quiz.questions.length} />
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
              selected={(answers[question.id] ?? []).includes(letter)}
              multiSelect={question.question_format === 'checkbox'}
              disabled={isSubmitting}
              onPress={() =>
                selectOption(question.id, question.question_format, letter)
              }
            />
          ))}
        </ScrollView>
        {submitError ? (
          <AppText
            accessibilityRole="alert"
            style={{ color: colors.danger, marginBottom: spacing.xs }}
          >
            {submitError}
          </AppText>
        ) : null}
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Button
              title="Sebelumnya"
              variant="secondary"
              disabled={currentIndex === 0 || isSubmitting}
              onPress={() => setCurrentIndex((index) => index - 1)}
            />
          </View>
          <View style={{ flex: 1 }}>
            {isLastQuestion ? (
              <Button
                title={submitError ? 'Coba kirim lagi' : 'Selesai'}
                loading={isSubmitting}
                onPress={() => {
                  if (unanswered > 0) setShowIncompleteDialog(true);
                  else void submitQuiz();
                }}
              />
            ) : (
              <Button
                title="Berikutnya"
                disabled={isSubmitting}
                onPress={() => setCurrentIndex((index) => index + 1)}
              />
            )}
          </View>
        </View>
      </View>
      <ConfirmDialog
        visible={showLeaveDialog}
        title="Keluar dari kuis?"
        message="Jawaban kuis ini belum tersimpan. Jika keluar, kuis akan mulai dari awal saat dibuka lagi."
        primaryLabel="Tetap di sini"
        secondaryLabel="Keluar"
        onPrimary={() => setShowLeaveDialog(false)}
        onSecondary={leaveQuiz}
      />
      <ConfirmDialog
        visible={showIncompleteDialog}
        title="Masih ada soal kosong"
        message={`Masih ada ${unanswered} soal belum dijawab. Kamu tetap bisa mengirim kuis sekarang.`}
        primaryLabel="Kembali ke soal"
        secondaryLabel="Kirim sekarang"
        onPrimary={() => setShowIncompleteDialog(false)}
        onSecondary={() => void submitQuiz()}
      />
    </ScreenContainer>
  );
}
