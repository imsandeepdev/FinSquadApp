import React from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppButton, AppIcon, AppText, Avatar, Card, ListRow, ScreenLayout, StatusChip,
} from '../../../../components';
import { MFI_ROUTES, NAVIGATE_NAME } from '../../../../utils/const';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { useDialog } from '../../../../utils/provider/dialogProvider';
import { OFFICER } from '../../mock';
import { styles } from './styles';

const ProfileScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { mode, themeColor: c }, toggleTheme } = useTheme();
  const toast = useToast();
  const { confirm } = useDialog();

  const switchTheme = () => {
    toggleTheme();
    toast.show(mode === 'dark' ? 'Light mode on' : 'Dark mode on', { icon: 'moon' });
  };

  const confirmLogout = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'You will need to sign in again on this phone.',
      confirmLabel: 'Log out',
      tone: 'danger',
      icon: 'logout',
    });
    if (ok) {
      navigation.reset({ index: 0, routes: [{ name: NAVIGATE_NAME.LOGIN }] });
    }
  };

  return (
    <ScreenLayout title="Profile & settings" subtitle={`${OFFICER.name} · ${OFFICER.empCode}`}>
      <Card style={styles.who}>
        <Avatar name={OFFICER.name} size={48} />
        <View style={styles.whoText}>
          <AppText variant="h" numberOfLines={1}>{OFFICER.name}</AppText>
          <AppText variant="xs" tone="muted" numberOfLines={1}>
            {OFFICER.role} · {OFFICER.branch} ({OFFICER.branchCode})
          </AppText>
        </View>
      </Card>

      <Card padded={false}>
        <Pressable onPress={() => navigation.navigate(MFI_ROUTES.NO_PRODUCT)}>
          <ListRow chevron icon="briefcase" title="Assigned product" subtitle="Set by your manager · decides your screens" />
          <View style={styles.productChip}>
            <StatusChip keepCase icon="users" label={`${OFFICER.product.code} · ${OFFICER.product.name}`} />
          </View>
        </Pressable>
        <ListRow
          divider
          icon="smartphone"
          title="This phone"
          subtitle={`${OFFICER.phoneModel} · app ${OFFICER.appVersion} · last login 08:02`}
          right={<StatusChip size="sm" tone="success" icon="shieldCheck" label="Active" />}
        />
        <ListRow
          divider
          chevron
          icon="globe"
          title="App language"
          subtitle="English · KFS and consents pick their own"
          onPress={() => toast.show('Language options open in a later release', { tone: 'info' })}
        />
        <ListRow
          divider
          icon="moon"
          title="Dark mode"
          subtitle="Easier to read in low light"
          right={
            <Switch
              value={mode === 'dark'}
              onValueChange={switchTheme}
              trackColor={{ false: c.borderStrong, true: c.primaryLightText }}
              thumbColor={c.white}
            />
          }
        />
        <ListRow
          divider
          icon="sync"
          title="Offline data"
          subtitle="Today’s meetings + 86 customers on this phone"
          right={<StatusChip size="sm" tone="success" icon="check" label="Synced" />}
        />
      </Card>

      <AppButton variant="secondary" icon="logout" title="Log out" onPress={confirmLogout} />
      <View style={styles.note}>
        <AppIcon name="lock" size={14} color={c.textMuted} />
        <AppText variant="caption" tone="muted">Log out is blocked while records wait to sync</AppText>
      </View>
    </ScreenLayout>
  );
};

export default ProfileScreen;
