import React, { useCallback, useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { AppText, Card, EmptyState, ListRow, ScreenLayout, SkeletonList, StatusChip } from '../../../../common/components';
import { callState } from '../../../../reduxSaga/Slice/common/apiStatus';
import { homeRequests } from '../../../../reduxSaga/Slice/home/homeSlice';
import { notificationGroups, notificationIcon, notificationTarget } from '../../../../reduxSaga/Helper/home/homeHelper';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { AgentNotification } from '../../../../reduxSaga/TypeRequest/home/homeTypes';
import { whenText } from '../Home/view';
import { useOpenCustomer } from '../useOpenCustomer';

/**
 * Notifications (77): what credit, the branch, the bank or the system did with this officer's customers, groups or cash in the last
 * 30 days. Showing the list marks it read (78, up to its largest id); the red dots stay until the screen is left.
 */
const NotificationsScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();
  const list = useAppSelector(s => s.home.notifications);
  const read = useAppSelector(s => callState(s.home.status, 'fetchNotifications'));
  const { openById, openAt } = useOpenCustomer();

  const load = useCallback(() => {
    dispatch(homeRequests.fetchNotifications(undefined, {
      onSuccess: res => {
        const upTo = Math.max(0, ...res.items.map(n => n.id));
        if (upTo && res.unread) dispatch(homeRequests.readNotifications(upTo));
      },
    }));
  }, [dispatch]);
  useEffect(load, [load]);

  const open = (n: AgentNotification) => {
    const to = notificationTarget(n);
    if (!to) return;
    if ('customerId' in to) to.route ? openAt(to.customerId, to.route) : openById(to.customerId);
    else navigation.navigate(to.route, to.params);
  };

  const groups = notificationGroups(list?.items ?? []);
  return (
    <ScreenLayout title="Notifications" subtitle={list ? `Last ${list.days} days` : undefined} onRefresh={load} refreshing={read.loading && !!list}>
      {!list && read.loading ? <SkeletonList /> : null}
      {!list && read.error ? <EmptyState icon="wifiOff" title="Could not load the notifications" description={read.error.message} action={{ label: 'Try again', onPress: load }} /> : null}
      {list && !list.items.length ? <EmptyState icon="bell" title="Nothing new" description="What credit, your branch or the bank does with your customers shows here." /> : null}
      {groups.map(g => (
        <React.Fragment key={g.title}>
          <AppText variant="caps" tone="muted">{g.title}</AppText>
          <Card padded={false}>
            {g.items.map((n, i) => (
              <ListRow
                key={n.id}
                divider={i > 0}
                icon={notificationIcon(n.kind)}
                tone={n.tone}
                title={n.title}
                subtitle={[n.name, n.detail].filter(Boolean).join(' · ') || undefined}
                onPress={notificationTarget(n) ? () => open(n) : undefined}
                right={
                  n.read
                    ? <AppText variant="xs" tone="muted">{whenText(n.at)}</AppText>
                    : <StatusChip label="New" tone="danger" size="sm" />
                }
              />
            ))}
          </Card>
        </React.Fragment>
      ))}
    </ScreenLayout>
  );
};

export default NotificationsScreen;
