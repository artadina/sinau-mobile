import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { BASE_URL } from '../api/client';
import type { ModuleSummary } from '../api/learning';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { clampProgressPercentage } from '../utils/moduleProgress';
import { formatDuration } from '../utils/formatDuration';
import { AppText } from './AppText';
import { Card } from './Card';
import { ModuleProgressSummary } from './ModuleProgressSummary';

function coverUri(cover: string) {
  if (cover.startsWith('http://') || cover.startsWith('https://')) {
    return cover;
  }
  return `${BASE_URL.replace(/\/$/, '')}/${cover.replace(/^\/+/, '')}`;
}

export function ModuleCard({ module }: { module: ModuleSummary }) {
  const [coverFailed, setCoverFailed] = useState(false);
  const progressValue = clampProgressPercentage(module.progress_percentage);

  return (
    <Pressable
      accessibilityHint="Buka detail modul"
      accessibilityLabel={`${module.title}, progres ${progressValue}%, ${module.progress.position_label}`}
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
      onPress={() =>
        router.push({
          pathname: '/modules/[moduleId]',
          params: { moduleId: String(module.id) },
        })
      }
    >
      <Card style={{ padding: spacing.sm }}>
        {module.cover && !coverFailed ? (
          <Image
            accessibilityLabel={`Sampul ${module.title}`}
            contentFit="cover"
            source={coverUri(module.cover)}
            style={{
              backgroundColor: colors.primarySoft,
              borderRadius: spacing.inputRadius,
              height: spacing.coverHeight,
              width: '100%',
            }}
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <View
            accessibilityLabel="Sampul belum tersedia"
            style={{
              alignItems: 'center',
              backgroundColor: colors.primarySoft,
              borderRadius: spacing.inputRadius,
              height: spacing.coverHeight,
              justifyContent: 'center',
            }}
          >
            <AppText variant="caption">Sampul belum tersedia</AppText>
          </View>
        )}
        <AppText
          variant="heading"
          style={{ marginTop: spacing.md, marginBottom: spacing.xxs }}
        >
          {module.title}
        </AppText>
        <AppText variant="body" style={{ marginBottom: spacing.sm }}>
          {module.description}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: spacing.xs }}>
          {module.active_unit_count} unit · {formatDuration(module.estimated_duration)}
        </AppText>
        <ModuleProgressSummary
          progressPercentage={module.progress_percentage}
          progress={module.progress}
        />
      </Card>
    </Pressable>
  );
}
