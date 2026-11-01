import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText, Avatar, Card, CountBadge, Eyebrow, ListCard, ScreenLayout, StatusChip, TabHeader,
} from '../../../../components';
import { useToast } from '../../../../utils/provider/toastProvider';
import { OFFICER } from '../../mock';
import { MENU, MenuItem, PROFILE_TAGS, ROLE_VIEWS, Target } from './const';
import { styles } from './styles';

const MoreScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();

  const open = (t: Target) =>
    'tab' in t
      ? navigation.navigate('MainApp', { screen: t.tab, params: t.params })
      : navigation.navigate(t.route, t.params);

  const rows = (items: MenuItem[]) =>
    items.map(({ to, count, soon, ...m }) => ({
      ...m,
      right: count ? <CountBadge value={count} /> : undefined,
      chevron: !count,
      onPress: to ? () => open(to) : soon ? () => toast.show(soon, { tone: 'info' }) : undefined,
    }));

  return (
    <ScreenLayout header={<TabHeader eyebrow={OFFICER.name} title="More" />}>
      <Card style={styles.profile}>
        <View style={styles.who}>
          <Avatar name={OFFICER.name} size={48} />
          <View style={styles.whoText}>
            <AppText variant="h2" numberOfLines={1}>{OFFICER.name}</AppText>
            <AppText variant="xs" tone="muted" numberOfLines={1}>
              {OFFICER.role} · {OFFICER.branch} ({OFFICER.branchCode})
            </AppText>
          </View>
        </View>
        <View style={styles.tags}>
          <StatusChip keepCase icon="users" label={PROFILE_TAGS.product} />
          <StatusChip keepCase icon="mapPin" label={PROFILE_TAGS.book} />
        </View>
      </Card>

      <ListCard items={rows(MENU)} />

      <View style={styles.section}>
        <Eyebrow>Role views (demo)</Eyebrow>
        <ListCard items={rows(ROLE_VIEWS)} />
        <AppText variant="caption" tone="muted">Shown only with that role in the real app. Same app, different screens.</AppText>
      </View>
    </ScreenLayout>
  );
};

export default MoreScreen;
