import React, { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppButton, AppText, Card, Eyebrow, ListRow, ScreenLayout, StatusChip,
} from '../../../../common/components';
import { NAVIGATE_NAME } from '../../../../common/utils/const';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { useDialog } from '../../../../common/utils/provider/dialogProvider';
import { authRequests } from '../../../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import IdCard from '../IdCard';
import PasswordSheet from '../More/PasswordSheet';
import { styles } from './styles';

/** Settings (More tab): who is logged in, then appearance, security, the assigned product, sync, and log out. */
const ProfileScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { mode, themeColor: c }, toggleTheme } = useTheme();
  const toast = useToast();
  const { confirm } = useDialog();
  const dispatch = useAppDispatch();
  const user = useAppSelector(s => s.auth.user);
  const loggingOut = useAppSelector(s => !!s.auth.status.logout?.loading);
  const [changing, setChanging] = useState(false);

  // API 2: refresh the profile each time it opens.
  useEffect(() => {
    dispatch(authRequests.fetchMe());
  }, [dispatch]);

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
      // The session ends on this phone even when the server call fails (offline).
      dispatch(authRequests.logout(undefined, {
        onSuccess: () => navigation.reset({ index: 0, routes: [{ name: NAVIGATE_NAME.LOGIN }] }),
      }));
    }
  };

  const dark = mode === 'dark';
  return (
    <ScreenLayout title="Settings">
      <IdCard user={user} />

      <Eyebrow>Appearance</Eyebrow>
      <Card padded={false}>
        <ListRow
          icon="moon"
          tone="review"
          title="Dark mode"
          subtitle="Easier to read in low light"
          right={<Switch value={dark} onValueChange={switchTheme} trackColor={{ false: c.borderStrong, true: c.appColor }} thumbColor={c.white} />}
        />
        <ListRow
          divider
          chevron
          icon="globe"
          tone="info"
          title="App language"
          subtitle="English · KFS and consents pick their own"
          onPress={() => toast.show('Language options open in a later release', { tone: 'info' })}
        />
      </Card>

      <Eyebrow>Security</Eyebrow>
      <Card padded={false}>
        <ListRow chevron icon="lock" tone="danger" title="Change password" subtitle="Logs out your other phones" onPress={() => setChanging(true)} />
        <ListRow
          divider
          icon="smartphone"
          title="This phone"
          subtitle={user ? `${user.phoneModel} · app ${user.appVersion} · last login ${new Date(user.lastLoginAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}
          right={<StatusChip size="sm" tone="success" icon="shieldCheck" label="Active" />}
        />
      </Card>

      {/* `product` is null for everyone but the agent: the line is not shown then. */}
      {user?.product ? (
        <>
          <Eyebrow>Work</Eyebrow>
          <Card padded={false}>
            <ListRow icon="briefcase" title="Assigned product" subtitle="Set by your manager · decides your screens" />
            <View style={styles.productChip}>
              <StatusChip keepCase icon="users" label={`${user.product.code} · ${user.product.name}`} />
            </View>
          </Card>
        </>
      ) : null}

      <Eyebrow>Data on this phone</Eyebrow>
      <Card padded={false}>
        {/* Every save goes straight to the server: nothing waits on the phone until the offline queue is built. */}
        <ListRow icon="sync" tone="success" title="Sync status" subtitle="Everything is on the server" right={<StatusChip size="sm" tone="success" icon="check" label="Synced" />} />
      </Card>

      <AppButton variant="danger" icon="logout" title="Log out" loading={loggingOut} onPress={confirmLogout} />
      <AppText variant="caption" tone="muted" align="center">{`You will need to sign in again on this phone.${user?.appVersion ? `\nLoanSetu agent app · version ${user.appVersion}` : ''}`}</AppText>
      <PasswordSheet visible={changing} onClose={() => setChanging(false)} />
    </ScreenLayout>
  );
};

export default ProfileScreen;
