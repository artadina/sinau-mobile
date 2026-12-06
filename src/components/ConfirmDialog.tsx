import { Modal, View } from 'react-native';
import { AppText } from './AppText';
import { Button } from './Button';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  primaryLabel: string;
  secondaryLabel?: string;
  onPrimary: () => void;
  onSecondary?: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
}: ConfirmDialogProps) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onPrimary}
      transparent
      visible={visible}
    >
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: colors.scrim,
          flex: 1,
          justifyContent: 'center',
          padding: spacing.xl,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: spacing.cardRadius,
            padding: spacing.lg,
          }}
        >
          <AppText variant="heading" style={{ marginBottom: spacing.sm }}>
            {title}
          </AppText>
          <AppText variant="body" style={{ marginBottom: spacing.lg }}>
            {message}
          </AppText>
          <Button title={primaryLabel} onPress={onPrimary} />
          {secondaryLabel && onSecondary ? (
            <Button
              title={secondaryLabel}
              variant="secondary"
              onPress={onSecondary}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
