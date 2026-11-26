import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { BASE_URL } from '../api/client';
import type { ModuleSummary } from '../api/learning';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { formatDuration } from '../utils/formatDuration';
import { AppText } from './AppText';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';

function coverUri(cover: string) {
  if (cover.startsWith('http://') || cover.startsWith('https://')) {
    return cover;
  }
  return `${BASE_URL.replace(/\/$/, '')}/${cover.replace(/^\/+/, '')}`;
}

export function ModuleCard({ module }: { module: ModuleSummary }) {
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <Pressable
      accessibilityHint="Buka detail modul"
      accessibilityLabel={`${module.title}, progres ${module.progress_percentage}%`}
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
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
          }}
        >
          <View style={{ flex: 1 }}>
            <ProgressBar
              progress={module.progress_percentage}
              label={`Progres ${module.progress_percentage}%`}
            />
          </View>
          <AppText variant="caption">{module.progress_percentage}%</AppText>
        </View>
      </Card>
    </Pressable>
  );
}
