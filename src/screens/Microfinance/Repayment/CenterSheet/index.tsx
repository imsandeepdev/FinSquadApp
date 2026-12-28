import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppIcon, AppText, BottomSheet, Callout, SkeletonList, StatusChip } from '../../../../components';
import { responsiveSize as rs } from '../../../../res';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatMoney } from '../../../../utils/format';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { MeetingTicket as Ticket, dayText, groupAmounts, groupCollect, meetingAmounts, memberAmounts } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { centerRequests } from '../../../../reduxSaga/Slice/center/centerSlice';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { MeetingMember } from '../../../../reduxSaga/TypeRequest/collect';
import { useCenterApi, useCollectApi } from '../../useStageApi';
import { AmountBoxes } from '../MeetingTicket';

interface Props {
  /** The ticket that was tapped on Home; null = closed. */
  ticket: Ticket | null;
  onClose: () => void;
}

/**
 * The center sheet of a Home ticket: the center (24), its meeting (70) and whose cash is still in hand (87, waiting), read together.
 * The three amounts of the center, then of each group, then (a tap on the group) of its members. Collect opens the meeting on that
 * group; Deposit shows only for a group whose cash the officer still holds. Both follow the server's fields.
 */
const CenterSheet: React.FC<Props> = ({ ticket, onClose }) => {
  const { theme: { themeColor: c } } = useTheme();
  const navigation = useNavigation<any>();
  const { dispatch, collect, call } = useCollectApi();
  const { center: centers } = useCenterApi();
  const [open, setOpen] = useState<number | null>(null);
  const centerId = ticket?.centerId ?? null;

  useEffect(() => {
    if (centerId === null) return;
    setOpen(null);
    dispatch(centerRequests.fetchCenter(centerId));
    dispatch(collectRequests.fetchMeeting(centerId));
    dispatch(collectRequests.fetchReceipts({ view: 'waiting' }));
  }, [centerId, dispatch]);

  const meeting = collect.meeting?.centerId === centerId ? collect.meeting : null;
  const center = centers.center?.id === centerId ? centers.center : null;
  const read = call('fetchMeeting');
  const today = !!meeting?.isToday;
  const total = meeting ? (today ? meetingAmounts(meeting, true) : groupAmounts(meeting.groups.flatMap(g => g.members), false)) : ticket?.amounts;
  // Groups that are still being formed are not in the meeting (70): they come from the center (24), with their state.
  const forming = (center?.groups ?? []).filter(g => !meeting?.groups.some(m => m.id === g.id));
  const holds = (members: MeetingMember[]) =>
    collect.receipts?.view === 'waiting' && collect.receipts.items.some(r => r.turn === 'DEPOSIT' && members.some(m => m.customerId === r.customerId));
  const go = (route: string, params: object) => {
    onClose();
    navigation.navigate(route, params);
  };
  const footer = centerId === null ? undefined : meeting?.groups.length ? (
    <AppButton
      size="lg"
      icon="users"
      title={meeting.closing ? 'See the meeting' : today ? 'Go to the meeting' : 'Open the center meeting'}
      onPress={() => go(MFI_ROUTES.CENTER_MEETING, { centerId })}
    />
  ) : (
    <AppButton size="lg" variant="secondary" icon="mapPin" title="Open the center" onPress={() => go(MFI_ROUTES.CENTER_DETAIL, { centerId })} />
  );

  return (
    <BottomSheet visible={!!ticket} onClose={onClose} title={ticket?.name ?? ''} meta={ticket ? [ticket.badge, ticket.time].filter(Boolean).join(' · ') : undefined} maxHeight={0.9} footer={footer}>
      {total ? <AmountBoxes amounts={total} today={today || !!ticket?.today} /> : null}
      {meeting && !today && total?.date ? <AppText variant="xs" tone="muted">{`For the instalment of ${dayText(total.date)}`}</AppText> : null}
      {!meeting && read.loading ? <SkeletonList count={2} avatar={false} /> : null}
      {!meeting && read.error && !read.loading && !forming.length ? <Callout tone="warning" icon="alert" description={read.error.message} /> : null}

      {meeting?.groups.map(g => {
        const amounts = groupAmounts(g.members, today);
        const collectIt = groupCollect(g.members, today);
        const people = new Set(g.members.map(m => m.customerId)).size;
        const shown = open === g.id;
        return (
          <View key={g.id} style={[styles.group, { borderColor: c.borderColor }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`${g.name}, ${people} members`} style={styles.head} onPress={() => setOpen(shown ? null : g.id)}>
              <View style={styles.flex}>
                <AppText variant="body" bold numberOfLines={1}>{g.name}</AppText>
                <AppText variant="xs" tone="muted" num>{`${people} ${people === 1 ? 'member' : 'members'}${amounts.late > 0 ? ` · ${formatMoney(amounts.late)} late` : ''}`}</AppText>
              </View>
              <AppIcon name={shown ? 'chevDown' : 'chevRight'} size={18} color={c.primaryLightText} />
            </Pressable>
            <AmountBoxes amounts={amounts} today={today} />
            {shown ? g.members.map(m => {
              const a = memberAmounts(m, today);
              return (
                <View key={`${m.customerId}-${m.loanId ?? 'none'}`} style={[styles.member, { borderTopColor: c.borderSubtle }]}>
                  <View style={styles.flex}>
                    <AppText variant="sm" bold numberOfLines={1}>{m.name}</AppText>
                    <AppText variant="xs" tone="muted" num numberOfLines={1}>
                      {m.loanId === null || a.none ? [m.role, 'No loan'].filter(Boolean).join(' · ') : `${formatMoney(a.toCollect)} to collect · ${formatMoney(a.received)} received`}
                    </AppText>
                  </View>
                  {m.loanId === null || a.none ? null : <AppText variant="sm" bold num tone={a.left > 0 ? (today ? 'danger' : 'warning') : 'success'}>{a.left > 0 ? `${formatMoney(a.left)} left` : 'In'}</AppText>}
                </View>
              );
            }) : null}
            {collectIt.can || collectIt.why || holds(g.members) ? (
              <View style={styles.actions}>
                {collectIt.can || collectIt.why ? (
                  <AppButton size="sm" containerStyle={styles.flex} icon="wallet" title={collectIt.why ?? 'Collect'} disabled={!collectIt.can} onPress={() => go(MFI_ROUTES.CENTER_MEETING, { centerId, groupId: g.id })} />
                ) : null}
                {holds(g.members) ? <AppButton size="sm" variant="secondary" containerStyle={styles.flex} icon="banknote" title="Deposit" onPress={() => go(MFI_ROUTES.CASH, {})} /> : null}
              </View>
            ) : null}
          </View>
        );
      })}
      {forming.map(g => (
        <View key={g.id} style={[styles.group, { borderColor: c.borderColor }]}>
          <View style={styles.head}>
            <View style={styles.flex}>
              <AppText variant="body" bold numberOfLines={1}>{g.name}</AppText>
              <AppText variant="xs" tone="muted">{g.memberCount ? `${g.memberCount} ${g.memberCount === 1 ? 'member' : 'members'}` : 'No member assigned yet'}</AppText>
            </View>
            <StatusChip size="sm" keepCase label={g.status} />
          </View>
        </View>
      ))}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: rs(10), padding: rs(12), borderRadius: rs(14), borderWidth: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
  member: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingTop: rs(8), borderTopWidth: 1 },
  actions: { flexDirection: 'row', gap: rs(10) },
});

export default CenterSheet;
