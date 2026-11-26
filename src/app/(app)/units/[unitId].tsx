import { useLocalSearchParams } from 'expo-router';
import { AppText } from '../../../components/AppText';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { spacing } from '../../../theme/spacing';

export default function UnitPlaceholderScreen() {
  const { title: routeTitle } = useLocalSearchParams<{ title?: string }>();
  const title = Array.isArray(routeTitle) ? routeTitle[0] : routeTitle;

  return (
    <ScreenContainer>
      <AppText variant="title" style={{ marginBottom: spacing.md }}>
        Unit: {title ?? ''}
      </AppText>
      <AppText variant="body">
        Halaman unit akan tersedia pada tahap berikutnya.
      </AppText>
    </ScreenContainer>
  );
}
