import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppIcon, AppText, BottomSheet, Callout, ListRow, SearchBar, SkeletonList, StatusChip, Toggle } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { formatINR } from '../../../../../common/utils/format';
import { isSessionError } from '../../../../../reduxSaga/Helper/common/apiHelper';
import { memberProblems } from '../../../../../reduxSaga/Helper/group/groupHelper';
import { groupRequests } from '../../../../../reduxSaga/Slice/group/groupSlice';
import { ApiError } from '../../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Candidate, Group } from '../../../../../reduxSaga/TypeRequest/group/groupTypes';
import { useGroupApi } from '../../../useStageApi';
import { styles } from './styles';

interface Props {
  visible: boolean;
  group: Group;
  onClose: () => void;
  onAdded: (customerIds: number[]) => void;
  /** Her file is not ready for a group: open it. */
  onOpenCustomer: (customerId: number) => void;
  /** She is not a customer yet: start her onboarding. */
  onNewCustomer: () => void;
}

/** Until the list (31) brings the branch's own distance. */
const FAR_M = 1000;

/**
 * Add members: the server's list of who can join and why the others cannot. One row ticked greys the ones who cannot join together
 * with her (same household, close relative). All ticked customers go in one call: all join, or none.
 */
const AddSheet: React.FC<Props> = ({ visible, group, onClose, onAdded, onOpenCustomer, onNewCustomer }) => {
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const { dispatch, file, group: state, call } = useGroupApi();
  const read = call('fetchCandidates');
  const adding = call('addMembers').loading;
  const [ticked, setPicked] = useState<number[]>([]);
  const [problems, setProblems] = useState<Record<number, string>>({});
  const [query, setQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const openCustomer = useRef<number | null>(null);
  openCustomer.current = file?.customer.id ?? null;

  const load = () =>
    dispatch(
      groupRequests.fetchCandidates(group.id, {
        // The customer the officer is working on is ticked first.
        onSuccess: res => {
          const id = openCustomer.current;
          if (id !== null && res.items.some(c => c.customerId === id && c.canJoin)) setPicked(p => (p.length ? p : [id]));
        },
      }),
    );
  useEffect(() => {
    if (!visible) return;
    setPicked([]);
    setProblems({});
    setQuery('');
    load();
    // Each time the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, group.id]);

  const list = state.candidates?.groupId === group.id ? state.candidates : null;
  const items = list?.items ?? [];
  // After a lost answer she may have joined: then she is no longer in the list, and her tick does not count.
  const picked = ticked.filter(id => items.some(c => c.customerId === id));
  const room = group.size.max - group.size.members;
  const q = query.trim().toLowerCase();
  const shown = items.filter(c => (!verifiedOnly || c.verified) && [c.name, c.customerNo, c.applicationNo ?? ''].some(v => v.toLowerCase().includes(q)));

  /** Why she cannot be ticked now; null when she can. */
  const blocked = (c: Candidate): string | null => {
    if (!c.canJoin) return c.reason ?? 'Cannot join this group';
    const mine = c.clashes.find(x => picked.includes(x.customerId));
    if (mine) return mine.reason;
    const theirs = items.find(x => picked.includes(x.customerId) && x.clashes.some(y => y.customerId === c.customerId));
    return theirs ? theirs.clashes.find(y => y.customerId === c.customerId)!.reason : null;
  };

  const toggle = (id: number) => {
    if (picked.includes(id)) setPicked(p => p.filter(x => x !== id));
    else if (picked.length >= room) toast.show(`A group can have at most ${group.size.max} members`, { tone: 'info' });
    else setPicked(p => [...p, id]);
  };

  const add = () => {
    setProblems({});
    dispatch(
      groupRequests.addMembers(picked, {
        onSuccess: () => onAdded(picked),
        // The ticks stay; the saga reads the group and this list again, as she may have joined all the same.
        onError: (e: ApiError) => {
          if (isSessionError(e)) return;
          setProblems(Object.fromEntries(memberProblems(e).map(p => [p.customerId, p.message ?? p.code])));
          toast.show(e.message, { tone: 'danger' });
        },
      }),
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={`Add members · ${group.name}`}
      meta={`${group.size.members + picked.length} of ${group.size.max}`}
      footer={<AppButton title={picked.length ? `Add ${picked.length}` : 'Add'} disabled={!picked.length || adding} loading={adding} onPress={add} />}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Name, CUS- or APP- number" />
      <View style={styles.filter}>
        <Toggle label="Verified only" value={verifiedOnly} onValueChange={setVerifiedOnly} />
      </View>
      {read.error && !read.loading ? (
        <Callout tone="danger" icon="alert" title="Could not load the customers" description={read.error.message} action={{ label: 'Retry', onPress: load }} />
      ) : null}
      {read.loading && !list ? <SkeletonList count={4} /> : null}
      {shown.map((c, i) => {
        const on = picked.includes(c.customerId);
        const why = on ? null : blocked(c);
        const problem = problems[c.customerId];
        return (
          <View key={c.customerId} style={why ? styles.off : undefined}>
            <ListRow
              divider={i > 0}
              title={c.name}
              subtitle={[c.customerNo, c.amount ? formatINR(c.amount) : null, c.frequencyText].filter(Boolean).join(' · ')}
              right={<AppIcon name={on ? 'checkCircle' : 'dashed'} size={22} color={on ? themeColor.appColor : themeColor.textSubtle} />}
              onPress={why || adding ? undefined : () => toggle(c.customerId)}
            />
            <View style={styles.below}>
              {why || problem ? <AppText variant="xs" tone="danger" bold>{problem ?? why}</AppText> : null}
              <View style={styles.chips}>
                <StatusChip size="sm" label={c.verified ? 'Verified' : 'KYC pending'} tone={c.verified ? 'success' : 'warning'} icon={c.verified ? 'shieldCheck' : 'clock'} />
                {c.distanceM != null && c.distanceM > (list?.maxDistanceM ?? FAR_M) ? (
                  <StatusChip size="sm" keepCase label={`${(c.distanceM / 1000).toFixed(1)} km from the center`} tone="warning" icon="mapPin" />
                ) : null}
                {c.code === 'MEMBER_NOT_READY' || c.code === 'SAME_HOUSEHOLD' ? <AppButton size="sm" variant="tonal" title="Open her file" onPress={() => onOpenCustomer(c.customerId)} /> : null}
              </View>
            </View>
          </View>
        );
      })}
      {list && !shown.length ? (
        <AppText variant="sm" tone="muted">{items.length ? 'No match.' : 'No customers yet: fill their loan application first.'}</AppText>
      ) : null}
      {list?.more ? <AppText variant="xs" tone="muted">Only the first 200 customers are shown.</AppText> : null}
      {list ? (
        <Callout
          tone="neutral"
          icon="userPlus"
          title="Not in this list?"
          description="Only your customers with a saved loan application show here. Onboard her first, then add her to this group."
          action={{ label: 'Onboard a new customer', onPress: onNewCustomer }}
        />
      ) : null}
    </BottomSheet>
  );
};

export default AddSheet;
