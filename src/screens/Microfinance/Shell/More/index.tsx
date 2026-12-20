import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText, Avatar, Card, CountBadge, Eyebrow, ListCard, ScreenLayout, StatusChip, TabHeader,
} from '../../../../components';
import { useToast } from '../../../../utils/provider/toastProvider';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { MENU, MenuItem, ROLE_VIEWS, Target } from './const';
import PasswordSheet from './PasswordSheet';
import { styles } from './styles';

const MoreScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const user = useAppSelector(s => s.auth.user);
  const { centers, customers } = useAppSelector(s => s.home);
  const [changing, setChanging] = useState(false);

  const open = (t: Target) =>
    'tab' in t
      ? navigation.navigate('MainApp', { screen: t.tab, params: t.params })
      : navigation.navigate(t.route, t.params);

  const rows = (items: MenuItem[]) =>
    items.map(({ to, count, soon, password, ...m }) => ({
      ...m,
      right: count ? <CountBadge value={count} /> : undefined,
      chevron: !count,
      onPress: to ? () => open(to) : password ? () => setChanging(true) : soon ? () => toast.show(soon, { tone: 'info' }) : undefined,
    }));

  return (
    <ScreenLayout header={<TabHeader eyebrow={user?.name ?? ''} title="More" />}>
      <Card style={styles.profile}>
        <View style={styles.who}>
          <Avatar name={user?.name ?? ''} size={48} />
          <View style={styles.whoText}>
            <AppText variant="h2" numberOfLines={1}>{user?.name}</AppText>
            <AppText variant="xs" tone="muted" numberOfLines={1}>
              {user ? `${user.role} · ${user.branch} (${user.branchCode})` : ''}
            </AppText>
          </View>
        </View>
        <View style={styles.tags}>
          {user?.product ? <StatusChip keepCase icon="users" label={user.product.name} /> : null}
          {centers && customers ? <StatusChip keepCase icon="mapPin" label={`${centers.length} centers · ${customers.total} customers`} /> : null}
        </View>
      </Card>

      <ListCard items={rows(MENU)} />

      <View style={styles.section}>
        <Eyebrow>Role views (demo)</Eyebrow>
        <ListCard items={rows(ROLE_VIEWS)} />
        <AppText variant="caption" tone="muted">Shown only with that role in the real app. Same app, different screens.</AppText>
      </View>
      <PasswordSheet visible={changing} onClose={() => setChanging(false)} />
    </ScreenLayout>
  );
};

export default MoreScreen;
