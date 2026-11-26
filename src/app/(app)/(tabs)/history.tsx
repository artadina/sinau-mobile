import { EmptyState } from '../../../components/EmptyState';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { AppText } from '../../../components/AppText';
import { spacing } from '../../../theme/spacing';

export default function HistoryScreen() {
  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.lg }}>
        Riwayat
      </AppText>
      <EmptyState title="Segera hadir" />
    </ScreenContainer>
  );
}
