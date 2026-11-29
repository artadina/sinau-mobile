import { useCallback } from 'react';
import { router } from 'expo-router';
import { getTestInfo, type TestType } from '../api/tests';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { useApiData } from '../hooks/useApiData';
import { spacing } from '../theme/spacing';

type TestEntryCardProps = {
  moduleId: string;
  type: TestType;
};

export function TestEntryCard({ moduleId, type }: TestEntryCardProps) {
  const load = useCallback(
    () => getTestInfo(moduleId, type),
    [moduleId, type]
  );
  const { state, retry } = useApiData(load, { refreshOnFocus: true });

  return (
    <Card>
      <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
        {type === 'pre' ? 'Pre-test' : 'Post-test'}
      </AppText>
      {state.status === 'loading' ? (
        <AppText variant="caption">Memuat informasi tes...</AppText>
      ) : state.status === 'error' ? (
        <>
          <AppText variant="body">
            Belum bisa memuat informasi tes. Silakan coba lagi.
          </AppText>
          <Button
            title="Coba lagi"
            variant="secondary"
            onPress={retry}
          />
        </>
      ) : (
        <>
          {state.data.locked || state.data.status === 'terkunci' ? (
            <>
              <AppText variant="body" style={{ marginBottom: spacing.xs }}>
                {state.data.message ?? 'Tes ini belum bisa dibuka.'}
              </AppText>
              {state.data.remaining_active_units !== undefined ? (
                <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                  Unit yang masih tersisa:{' '}
                  {state.data.remaining_active_units}.
                </AppText>
              ) : null}
              {state.data.hint ? (
                <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
                  {state.data.hint}
                </AppText>
              ) : null}
              <Button title="Terkunci" disabled />
            </>
          ) : (
            <Button
              title={
                state.data.status === 'selesai'
                  ? 'Lihat hasil'
                  : state.data.status === 'sedang_berjalan'
                    ? 'Lanjutkan'
                    : 'Mulai'
              }
              onPress={() =>
                router.push({
                  pathname: '/modules/[moduleId]/tests/[type]',
                  params: { moduleId, type },
                })
              }
            />
          )}
        </>
      )}
    </Card>
  );
}
