import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import type { HistoryAttempt, Badge, ProgressModule } from '../api/history';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import { clampProgressPercentage } from '../utils/moduleProgress';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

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

function formatShortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function testStatusMeta(status: string): {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
  symbol: SymbolName;
} {
  if (status === 'completed') {
    return {
      label: 'Selesai',
      color: colors.success,
      backgroundColor: colors.successSoft,
      borderColor: colors.successBorder,
      symbol: {
        ios: 'checkmark.circle.fill',
        android: 'check_circle',
        web: 'check_circle',
      },
    };
  }
  if (status === 'in_progress') {
    return {
      label: 'Sedang dikerjakan',
      color: colors.warning,
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
      symbol: {
        ios: 'clock.fill',
        android: 'schedule',
        web: 'schedule',
      },
    };
  }
  if (status === 'locked') {
    return {
      label: 'Belum terbuka',
      color: colors.warning,
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
      symbol: {
        ios: 'lock.fill',
        android: 'lock',
        web: 'lock',
      },
    };
  }
  return {
    label: 'Belum dikerjakan',
    color: colors.textMuted,
    backgroundColor: colors.screenBackground,
    borderColor: colors.border,
    symbol: {
      ios: 'circle',
      android: 'radio_button_unchecked',
      web: 'radio_button_unchecked',
    },
  };
}

function differenceChipMeta(scoreDifference: number | null): {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
  symbol: SymbolName;
} {
  if (scoreDifference === null) {
    return {
      label: 'Selisih: Belum tersedia',
      color: colors.textMuted,
      backgroundColor: colors.screenBackground,
      borderColor: colors.border,
      symbol: {
        ios: 'minus.circle',
        android: 'remove_circle_outline',
        web: 'remove_circle_outline',
      },
    };
  }
  if (scoreDifference > 0) {
    return {
      label: `Naik ${formatScore(scoreDifference)} poin`,
      color: colors.success,
      backgroundColor: colors.successSoft,
      borderColor: colors.successBorder,
      symbol: {
        ios: 'arrow.up.right',
        android: 'trending_up',
        web: 'trending_up',
      },
    };
  }
  if (scoreDifference < 0) {
    return {
      label: `Turun ${formatScore(Math.abs(scoreDifference))} poin`,
      color: colors.warning,
      backgroundColor: colors.warningSoft,
      borderColor: colors.warningBorder,
      symbol: {
        ios: 'arrow.down.right',
        android: 'trending_down',
        web: 'trending_down',
      },
    };
  }
  return {
    label: 'Nilai tetap (0 poin)',
    color: colors.textMuted,
    backgroundColor: colors.screenBackground,
    borderColor: colors.border,
    symbol: {
      ios: 'equal.circle',
      android: 'trending_flat',
      web: 'trending_flat',
    },
  };
}

function StatusChip({
  prefix,
  status,
}: {
  prefix: string;
  status: string;
}) {
  const meta = testStatusMeta(status);
  return (
    <View
      accessibilityLabel={`${prefix}: ${meta.label}`}
      style={{
        alignItems: 'center',
        backgroundColor: meta.backgroundColor,
        borderColor: meta.borderColor,
        borderRadius: 999,
        borderWidth: spacing.hairline,
        flexDirection: 'row',
        gap: spacing.xxs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
      }}
    >
      <SymbolView name={meta.symbol} size={14} tintColor={meta.color} />
      <AppText
        variant="caption"
        style={{
          color: meta.color,
          fontFamily: 'PlusJakartaSans_600SemiBold',
          fontSize: 12,
          lineHeight: 16,
        }}
      >
        {prefix}: {meta.label}
      </AppText>
    </View>
  );
}

function ScoreTile({
  label,
  score,
}: {
  label: string;
  score: number | null;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.screenBackground,
        borderColor: colors.border,
        borderRadius: spacing.inputRadius,
        borderWidth: spacing.hairline,
        flex: 1,
        padding: spacing.sm,
      }}
    >
      <AppText
        variant="caption"
        style={{ fontSize: 13, lineHeight: 18, marginBottom: spacing.xxs }}
      >
        {label}
      </AppText>
      {score === null ? (
        <AppText
          variant="bodyStrong"
          style={{
            color: colors.textMuted,
            fontSize: 14,
            lineHeight: 20,
          }}
        >
          Belum dikerjakan
        </AppText>
      ) : (
        <AppText variant="metric" style={{ color: colors.headerDark }}>
          {formatScore(score)}
        </AppText>
      )}
    </View>
  );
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
  const diffChip = differenceChipMeta(item.score_difference);
  const unitProgress =
    item.units_total > 0
      ? (item.units_completed / item.units_total) * 100
      : clampProgressPercentage(item.progress_percentage ?? 0);

  return (
    <Card style={{ padding: spacing.lg }}>
      <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
        {item.module.title}
      </AppText>

      <View
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.sm,
        }}
      >
        <ScoreTile label="Skor pre-test" score={item.pre_score} />
        <ScoreTile label="Skor post-test" score={item.post_score} />
      </View>

      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xs,
          marginBottom: spacing.md,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: diffChip.backgroundColor,
            borderColor: diffChip.borderColor,
            borderRadius: 999,
            borderWidth: spacing.hairline,
            flexDirection: 'row',
            gap: spacing.xxs,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xxs,
          }}
        >
          <SymbolView
            name={diffChip.symbol}
            size={14}
            tintColor={diffChip.color}
          />
          <AppText
            variant="caption"
            style={{
              color: diffChip.color,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 12,
              lineHeight: 16,
            }}
          >
            {diffChip.label}
          </AppText>
        </View>
        <AppText
          variant="caption"
          style={{ fontSize: 13, lineHeight: 18 }}
        >
          Jumlah pengerjaan: {item.attempt_count}
        </AppText>
      </View>

      <View style={{ marginBottom: spacing.md }}>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: spacing.xs,
          }}
        >
          <AppText variant="caption" style={{ fontSize: 13, lineHeight: 18 }}>
            Progres unit
          </AppText>
          <AppText
            variant="caption"
            style={{
              color: colors.text,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            {item.units_completed} dari {item.units_total} unit (
            {item.units_completed}/{item.units_total})
          </AppText>
        </View>
        <ProgressBar
          label={`Progres unit ${item.units_completed} dari ${item.units_total} unit`}
          progress={unitProgress}
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xs,
          marginBottom: spacing.md,
        }}
      >
        <StatusChip prefix="Pre-test" status={item.pre_test.status} />
        <StatusChip prefix="Post-test" status={item.post_test.status} />
      </View>

      {item.badge ? (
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
              ios: 'rosette',
              android: 'emoji_events',
              web: 'emoji_events',
            }}
            size={18}
            tintColor={colors.primary}
          />
          <AppText
            variant="caption"
            style={{
              color: colors.headerDark,
              flex: 1,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            Lencana: {item.badge.module.title}
          </AppText>
        </View>
      ) : null}

      <Button
        accessibilityLabel={
          item.attempt_count === 0
            ? `Mulai belajar ${item.module.title}`
            : `Lihat riwayat ${item.module.title}`
        }
        onPress={onPress}
        title={item.attempt_count === 0 ? 'Mulai belajar' : 'Lihat riwayat'}
        variant="secondary"
      />
    </Card>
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
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.primarySoft,
            borderRadius: spacing.inputRadius,
            height: 44,
            justifyContent: 'center',
            width: 44,
          }}
        >
          <SymbolView
            accessibilityLabel="Ikon lencana"
            name={{
              ios: 'rosette',
              android: 'emoji_events',
              web: 'emoji_events',
            }}
            size={22}
            tintColor={colors.primary}
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">{badge.module.title}</AppText>
          <AppText variant="caption" style={{ fontSize: 13, lineHeight: 18 }}>
            Diraih {formatShortDate(badge.earned_at)}
          </AppText>
        </View>
      </View>
    </Card>
  );
}

export function BadgeGridCard({
  title,
  earnedAt,
  earned = true,
}: {
  title: string;
  earnedAt?: string | null;
  earned?: boolean;
}) {
  return (
    <View
      accessibilityLabel={
        earned && earnedAt
          ? `${title}, diraih ${formatShortDate(earnedAt)}`
          : `${title}, belum diraih`
      }
      style={{
        alignItems: 'center',
        backgroundColor: earned ? colors.surface : colors.lockedSurface,
        borderColor: colors.border,
        borderRadius: spacing.cardRadius,
        borderWidth: spacing.hairline,
        flex: 1,
        opacity: earned ? 1 : 0.85,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.lg,
        ...shadows.card,
      }}
    >
      <View
        style={{
          alignItems: 'center',
          backgroundColor: earned ? colors.headerDark : colors.disabled,
          borderColor: earned ? colors.goldRing : colors.lockedRing,
          borderRadius: 34,
          borderWidth: 5,
          height: 68,
          justifyContent: 'center',
          marginBottom: spacing.sm,
          width: 68,
        }}
      >
        <SymbolView
          name={
            earned
              ? {
                  ios: 'rosette',
                  android: 'workspace_premium',
                  web: 'workspace_premium',
                }
              : {
                  ios: 'lock.fill',
                  android: 'lock',
                  web: 'lock',
                }
          }
          size={26}
          tintColor={earned ? colors.surface : colors.textMuted}
        />
      </View>
      <AppText
        variant="bodyStrong"
        style={{
          color: earned ? colors.text : colors.textMuted,
          fontSize: 15,
          lineHeight: 20,
          marginBottom: spacing.xxs,
          textAlign: 'center',
        }}
      >
        {title}
      </AppText>
      {earned && earnedAt ? (
        <AppText
          variant="caption"
          style={{ fontSize: 12, lineHeight: 16, textAlign: 'center' }}
        >
          Diraih {formatShortDate(earnedAt)}
        </AppText>
      ) : (
        <>
          <AppText
            variant="caption"
            style={{
              fontSize: 12,
              lineHeight: 16,
              marginBottom: spacing.xs,
              textAlign: 'center',
            }}
          >
            Belum diraih
          </AppText>
          <View
            style={{
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: 999,
              borderWidth: spacing.hairline,
              flexDirection: 'row',
              gap: spacing.xxs,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xxs,
            }}
          >
            <SymbolView
              name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
              size={12}
              tintColor={colors.textMuted}
            />
            <AppText
              variant="caption"
              style={{
                color: colors.textMuted,
                fontFamily: 'PlusJakartaSans_600SemiBold',
                fontSize: 11,
                lineHeight: 15,
              }}
            >
              Belum diraih
            </AppText>
          </View>
        </>
      )}
    </View>
  );
}

export function CelebrationCard({ badge }: { badge: Badge }) {
  return (
    <Card>
      <AppText accessibilityLabel="Ikon lencana baru" variant="heading">
        Selamat!
      </AppText>
      <AppText variant="body">
        Kamu menyelesaikan modul {badge.module.title} dan mendapat lencana.
      </AppText>
    </Card>
  );
}
