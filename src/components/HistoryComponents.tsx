import { Pressable, View } from 'react-native';
import type { HistoryAttempt, Badge, ProgressModule } from '../api/history';
import { AppText } from './AppText';
import { Card } from './Card';
import { spacing } from '../theme/spacing';
import { colors } from '../theme/colors';
import { clampProgressPercentage } from '../utils/moduleProgress';

function formatScore(value: number) {
  return value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function testStatusLabel(status: string) {
  if (status === 'completed') return 'Selesai';
  if (status === 'in_progress') return 'Sedang dikerjakan';
  if (status === 'locked') return 'Belum terbuka';
  return 'Belum dimulai';
}

export function ScoreBar({ label, score }: { label: string; score: number }) {
  return (
    <View
      accessibilityLabel={`${label}: ${formatScore(score)} dari 100`}
      style={{ marginBottom: spacing.md }}
    >
      <AppText variant="bodyStrong">{label}</AppText>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          marginTop: spacing.xs,
        }}
      >
        <View
          accessibilityLabel={`Batang nilai ${label}`}
          style={{
            backgroundColor: colors.primarySoft,
            borderRadius: spacing.buttonRadius,
            flex: 1,
            height: spacing.progressHeight,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              backgroundColor: colors.primary,
              borderRadius: spacing.buttonRadius,
              height: spacing.progressHeight,
              width: `${score}%`,
            }}
          />
        </View>
        <AppText variant="heading">{formatScore(score)}</AppText>
      </View>
    </View>
  );
}

export function ModuleHistoryCard({
  item,
  onPress,
}: {
  item: ProgressModule;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        item.attempt_count === 0
          ? `Mulai belajar ${item.module.title}`
          : `Lihat riwayat ${item.module.title}`
      }
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
    >
      <Card>
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          {item.module.title}
        </AppText>
        <AppText variant="body">Skor pre-test</AppText>
        <AppText variant="heading">
          {item.pre_score === null
            ? 'Belum dikerjakan'
            : formatScore(item.pre_score)}
        </AppText>
        <AppText variant="body">Skor post-test</AppText>
        <AppText variant="heading">
          {item.post_score === null
            ? 'Belum dikerjakan'
            : formatScore(item.post_score)}
        </AppText>
        <AppText variant="body">
          Selisih:{' '}
          {item.score_difference === null
            ? 'Belum tersedia'
            : `${item.score_difference > 0 ? '+' : ''}${formatScore(item.score_difference)}`}
        </AppText>
        <AppText variant="body">
          Jumlah pengerjaan: {item.attempt_count}
        </AppText>
        <AppText variant="body">
          Progres unit: {item.units_completed}/{item.units_total}
        </AppText>
        {item.progress_percentage !== undefined ? (
          <AppText variant="body">
            Progres modul: {clampProgressPercentage(item.progress_percentage)}%
          </AppText>
        ) : null}
        <AppText variant="body">
          Pre-test: {testStatusLabel(item.pre_test.status)}
        </AppText>
        <AppText variant="body">
          Post-test: {testStatusLabel(item.post_test.status)}
        </AppText>
        {item.badge ? (
          <AppText variant="bodyStrong" style={{ marginTop: spacing.xs }}>
            Lencana: {item.badge.module.title}
          </AppText>
        ) : null}
        {item.attempt_count === 0 ? (
          <AppText
            variant="bodyStrong"
            style={{ color: colors.primary, marginTop: spacing.sm }}
          >
            Mulai belajar
          </AppText>
        ) : (
          <AppText
            variant="bodyStrong"
            style={{ color: colors.primary, marginTop: spacing.sm }}
          >
            Lihat riwayat
          </AppText>
        )}
      </Card>
    </Pressable>
  );
}

export function AttemptRow({ attempt }: { attempt: HistoryAttempt }) {
  return (
    <Card>
      <AppText variant="bodyStrong">
        {attempt.type === 'pre' ? 'Pre-test' : 'Post-test'}
      </AppText>
      <AppText variant="heading">
        Skor: {formatScore(attempt.score)}
      </AppText>
      <AppText variant="caption">
        Tanggal: {formatDate(attempt.completed_at)}
      </AppText>
      {attempt.used_for_comparison ? (
        <AppText variant="caption" style={{ marginTop: spacing.xs }}>
          Dipakai untuk perbandingan
        </AppText>
      ) : null}
    </Card>
  );
}

export function BadgeItem({ badge }: { badge: Badge }) {
  return (
    <Card>
      <AppText accessibilityLabel="Ikon lencana" variant="heading">
        🏅 Lencana
      </AppText>
      <AppText variant="bodyStrong">{badge.module.title}</AppText>
      <AppText variant="caption">
        Diperoleh: {formatDate(badge.earned_at)}
      </AppText>
    </Card>
  );
}

export function CelebrationCard({ badge }: { badge: Badge }) {
  return (
    <Card>
      <AppText accessibilityLabel="Ikon lencana baru" variant="heading">
        🏅 Selamat!
      </AppText>
      <AppText variant="body">
        Kamu menyelesaikan modul {badge.module.title} dan mendapat lencana.
      </AppText>
    </Card>
  );
}
