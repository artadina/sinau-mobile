import { useCallback } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { getModuleHistory } from '../../../api/history';
import { AppText } from '../../../components/AppText';
import { AttemptRow, BadgeItem, ScoreBar } from '../../../components/HistoryComponents';
import { Button } from '../../../components/Button';
import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { LoadingState } from '../../../components/LoadingState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useApiData } from '../../../hooks/useApiData';
import { spacing } from '../../../theme/spacing';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function differenceLabel(value: number | null) {
  if (value === null) return 'Belum tersedia';
  const formatted = value.toLocaleString('id-ID', {
    maximumFractionDigits: 2,
  });
  return value > 0 ? `+${formatted}` : formatted;
}

function unitStatusLabel(status: 'not_started' | 'in_progress' | 'completed') {
  if (status === 'completed') return 'Selesai';
  if (status === 'in_progress') return 'Sedang dipelajari';
  return 'Belum dimulai';
}

export default function ModuleHistoryScreen() {
  const params = useLocalSearchParams<{ moduleId?: string }>();
  const moduleId = firstParam(params.moduleId);
  // FR-L24, FR-L25, AC-29: riwayat dan perbandingan memakai nilai dari server.
  const load = useCallback(async () => {
    if (!moduleId) throw new Error('Modul tidak dapat ditemukan.');
    return getModuleHistory(moduleId);
  }, [moduleId]);
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  if (state.status === 'loading') {
    return (
      <ScreenContainer centered>
        <LoadingState message="Memuat riwayat modul..." />
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer centered>
        <ErrorState
          message="Riwayat modul belum bisa dimuat. Silakan coba lagi."
          onRetry={retry}
        />
      </ScreenContainer>
    );
  }

  const { attempts, badge, comparison, module, units } = state.data;

  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        Riwayat {module.title}
      </AppText>
      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Perbandingan skor
      </AppText>
      {comparison.pre_score === null ? (
        <EmptyState
          title="Pre-test belum dikerjakan"
          description="Kamu bisa mulai belajar dan mencoba pre-test."
        />
      ) : (
        <ScoreBar label="Pre-test" score={comparison.pre_score} />
      )}
      {comparison.post_score === null ? (
        <EmptyState
          title="Post-test belum dikerjakan"
          description="Selesaikan unit belajar terlebih dahulu, lalu kerjakan post-test."
        />
      ) : (
        <ScoreBar label="Post-test" score={comparison.post_score} />
      )}
      <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
        Selisih: {differenceLabel(comparison.score_difference)}
      </AppText>
      {comparison.score_difference !== null &&
      comparison.score_difference < 0 ? (
        <AppText variant="body" style={{ marginBottom: spacing.lg }}>
          Terus semangat, pengerjaan berikutnya bisa lebih baik.
        </AppText>
      ) : (
        <AppText variant="body" style={{ marginBottom: spacing.lg }}>
          Terima kasih sudah terus belajar.
        </AppText>
      )}

      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Semua pengerjaan
      </AppText>
      {attempts.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat pengerjaan"
          description="Mulai belajar untuk membuka kesempatan mencoba tes."
        />
      ) : (
        attempts.map((attempt) => (
          <AttemptRow key={attempt.id} attempt={attempt} />
        ))
      )}

      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Progres unit
      </AppText>
      {units.length === 0 ? (
        <EmptyState title="Unit belajar belum tersedia." />
      ) : (
        units.map((unit) => (
          <AppText
            key={unit.id}
            variant="body"
            style={{ marginBottom: spacing.xs }}
          >
            {unit.title}: {unitStatusLabel(unit.status)}
          </AppText>
        ))
      )}

      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        Lencana
      </AppText>
      {badge ? (
        <BadgeItem badge={badge} />
      ) : (
        <EmptyState
          title="Lencana belum diperoleh"
          description="Selesaikan semua unit dan post-test untuk mendapatkannya."
        />
      )}
      <Button
        title="Kembali ke riwayat"
        variant="secondary"
        onPress={() => router.replace('/(app)/(tabs)/history')}
      />
    </ScreenContainer>
  );
}
