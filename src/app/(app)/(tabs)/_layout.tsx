import { NativeTabs } from 'expo-router/native-tabs';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';

export default function TabLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      indicatorColor={colors.primarySoft}
      labelStyle={{
        color: colors.textMuted,
        fontSize: typography.caption.fontSize,
      }}
      labelVisibilityMode="labeled"
      tintColor={colors.primary}
    >
      <NativeTabs.Trigger name="home" accessibilityLabel="Beranda">
        <NativeTabs.Trigger.Icon md="home" sf="house.fill" />
        <NativeTabs.Trigger.Label>Beranda</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="modules" accessibilityLabel="Modul">
        <NativeTabs.Trigger.Icon md="menu_book" sf="books.vertical.fill" />
        <NativeTabs.Trigger.Label>Modul</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history" accessibilityLabel="Riwayat">
        <NativeTabs.Trigger.Icon md="history" sf="clock.arrow.circlepath" />
        <NativeTabs.Trigger.Label>Riwayat</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="achievements" accessibilityLabel="Pencapaian">
        <NativeTabs.Trigger.Icon md="emoji_events" sf="rosette" />
        <NativeTabs.Trigger.Label>Pencapaian</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" accessibilityLabel="Profil">
        <NativeTabs.Trigger.Icon md="person" sf="person.fill" />
        <NativeTabs.Trigger.Label>Profil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
