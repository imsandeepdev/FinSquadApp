import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppDropdown, AppIcon, AppText, AppTextInput, BottomSheet, Callout, Card, ListRow, NextStepCard,
  ScreenLayout, SectionCard, StatusChip, Toggle,
} from '../../../../components';
import { formatDate } from '../../../../components/AppDatePicker';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/apiHelper';
import { canEditMembers, memberProblems, openChecks, waitingOnBranchManager } from '../../../../reduxSaga/Helper/groupHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/groupSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboardingSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { CheckStatus, GroupMember } from '../../../../reduxSaga/TypeRequest/groupTypes';
import { stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError, useOpenNext } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';

const CHECK_TONE: Record<CheckStatus, { tone: 'success' | 'warning' | 'danger' | 'neutral'; icon: 'checkCircle' | 'alert' | 'xCircle' | 'clock' }> = {
  passed: { tone: 'success', icon: 'checkCircle' },
  warning: { tone: 'warning', icon: 'alert' },
  failed: { tone: 'danger', icon: 'xCircle' },
  pending: { tone: 'neutral', icon: 'clock' },
};

/** "21/12/2026 · 11:00" in the phone's time. */
const dayAndTime = (iso: string) => {
  const d = new Date(iso);
  return `${formatDate(d)} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/**
 * A server group (route param `groupId`): GET /groups/:id (29), refreshed whenever it comes into view.
 * Roles and the no-relatives tick save with PATCH (30); members are added (31) and removed with a reason (32) while Forming.
 * The primary follows the server's nextAction: add members, fix checks, pledge, CGT, request GRT, wait for the Branch Manager.
 */
const ApiGroupView = () => {
  const navigation = useNavigation<any>();
  const groupId: number = useRoute<any>().params?.groupId;
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, group: state, call } = useGroupApi();
  const read = call('fetchGroup');
  const g = state.group?.id === groupId ? state.group : null;
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [problems, setProblems] = useState<Record<number, string>>({});
  const [removing, setRemoving] = useState<GroupMember | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    dispatch(groupRequests.fetchGroup(groupId));
  }, [dispatch, groupId]);
  useFocusEffect(load);

  if (!g) return <FileGate title="Group" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the group" onRetry={load} />;

  const editable = canEditMembers(g);
  const rolesOpen = g.status === 'Forming' || g.status === 'CGT';
  const memberOptions = g.members.map(m => ({ label: m.name, value: String(m.customerId) }));
  const leaderId = g.members.find(m => m.role === 'Leader')?.customerId;
  const secretaryId = g.members.find(m => m.role === 'Secretary')?.customerId;
  const waiting = waitingOnBranchManager(g);
  const open = openChecks(g);

  const patch = (body: Parameters<typeof groupRequests.updateGroup>[0]) =>
    dispatch(groupRequests.updateGroup(body, { onError: onApiError }));

  const openAdd = () => {
    setPicked([]);
    setProblems({});
    setAdding(true);
    dispatch(groupRequests.fetchCandidates());
  };
  const add = () =>
    dispatch(
      groupRequests.addMembers(picked, {
        onSuccess: res => {
          setAdding(false);
          toast.show(`${picked.length} added · ${res.size.members} members`);
          // Joining puts the open customer's loan in this center and group: refresh her file.
          if (file && picked.includes(file.customer.id)) dispatch(onboardingRequests.getCustomer(file.customer.id));
        },
        onError: (e: ApiError) => {
          if (isSessionError(e)) return;
          const list = memberProblems(e);
          setProblems(Object.fromEntries(list.map(p => [p.customerId, p.message ?? p.code])));
          toast.show(e.message, { tone: 'danger' });
        },
      }),
    );
  const remove = () =>
    removing &&
    dispatch(
      groupRequests.removeMember(
        { customerId: removing.customerId, reason },
        {
          onSuccess: () => {
            toast.show(`${removing.name} removed`);
            setRemoving(null);
            setReason('');
          },
          onError: onApiError,
        },
      ),
    );

  const go = (route: string) => navigation.navigate(route, { groupId });
  // Her file still says GROUP until it is read again after the Branch Manager passed the GRT.
  const isMember = !!file && g.members.some(m => m.customerId === file.customer.id);
  const openMember = (customerId: number) =>
    dispatch(onboardingRequests.getCustomer(customerId, { onSuccess: res => openNext(res, 'navigate'), onError: onApiError }));
  // The group may be opened from its center with no customer open: each member's row then leads to her confirmation.
  const passed = g.nextAction.key === 'done';
  const backToHub = () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true });
  let primary: ActionBarAction;
  switch (g.nextAction.key) {
    case 'add_members':
      primary = { label: 'Add members', icon: 'userPlus', onPress: openAdd };
      break;
    case 'pledge':
      primary = { label: 'Sign the pledge', icon: 'pen', onPress: () => go(MFI_ROUTES.GROUP_PLEDGE) };
      break;
    case 'cgt':
      primary = { label: `Start CGT ${g.cgt.next ?? ''}`.trim(), icon: 'arrowRight', onPress: () => go(MFI_ROUTES.CGT_SESSION) };
      break;
    case 'request_grt':
      primary = { label: 'Request GRT', icon: 'send', onPress: () => go(MFI_ROUTES.GRT_REQUEST) };
      break;
    case 'done':
      primary = isMember ? { label: 'Continue to confirmation', icon: 'arrowRight', onPress: () => openMember(file.customer.id) } : { label: 'Refresh', icon: 'refresh', onPress: load };
      break;
    case 'fix_checks':
      primary = { label: 'Refresh checks', icon: 'refresh', onPress: load, loading: read.loading };
      break;
    default:
      primary = { label: 'Refresh', icon: 'refresh', onPress: load, loading: read.loading };
  }
  const actions: ActionBarAction[] = isMember && g.nextAction.key !== 'done' ? [{ label: 'Back to application', onPress: backToHub }, primary] : [primary];

  return (
    <ScreenLayout
      title={g.name}
      subtitle={`Step ${STEP.group} of 10 · ${g.code ?? String(g.center?.name ?? '')} · ${g.status}`}
      stage={stageProps(STEP.group)}
      onRefresh={load}
      refreshing={read.loading}
      footer={<ActionBar actions={actions} hint={g.statusText} />}>
      {waiting ? (
        <NextStepCard state="waiting" who="Branch Manager" title={g.nextAction.text} description="The Branch Manager schedules and holds the GRT on the web panel. Pull to refresh later." />
      ) : (
        <NextStepCard title={g.nextAction.text} description={passed ? 'Tap a member to confirm her loan.' : open[0] ? `${open[0].label}: ${open[0].detail || open[0].status}` : g.statusText} />
      )}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} /> : null}

      <SectionCard
        title={`Members · ${g.size.members} of ${g.size.min}–${g.size.max}`}
        icon="users"
        titleStyle="bold"
        flush
        meta={editable && g.size.members < g.size.max ? <AppButton variant="tonal" size="sm" icon="userPlus" title="Add" onPress={openAdd} /> : undefined}>
        {g.members.map((m, i) => (
          <ListRow
            key={m.customerId}
            divider={i > 0}
            title={m.name}
            onPress={passed ? () => openMember(m.customerId) : undefined}
            chevron={passed}
            subtitle={[m.role, m.amount ? formatINR(m.amount) : null, m.frequency?.toLowerCase(), m.distanceM != null ? `${m.distanceM} m` : null].filter(Boolean).join(' · ')}
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {m.pledgeSigned ? <StatusChip label="Signed" tone="success" icon="check" size="sm" /> : null}
                {editable ? (
                  <AppButton variant="ghost" size="sm" icon="trash" title="Remove" onPress={() => setRemoving(m)} />
                ) : null}
              </View>
            }
          />
        ))}
        {!g.members.length ? <AppText variant="sm" tone="muted" style={{ padding: 14 }}>No members yet.</AppText> : null}
      </SectionCard>

      {rolesOpen && g.members.length ? (
        <SectionCard title="Roles" icon="user" titleStyle="bold">
          <AppDropdown
            title="Leader *"
            sheetTitle="Leader"
            value={leaderId ? String(leaderId) : ''}
            options={memberOptions}
            onSelect={v => patch({ leaderId: Number(v) })}
          />
          <AppDropdown
            title="Secretary *"
            sheetTitle="Secretary"
            value={secretaryId ? String(secretaryId) : ''}
            options={memberOptions.filter(o => o.value !== String(leaderId))}
            onSelect={v => patch({ secretaryId: Number(v) })}
          />
          <Toggle
            label="No two members are close relatives"
            description="I checked this with the members (officer's attestation)."
            value={g.noRelativesAttested}
            onValueChange={v => patch({ noRelativesAttested: v })}
          />
        </SectionCard>
      ) : null}

      <SectionCard title="Formation checks" icon="shieldCheck" titleStyle="bold" flush>
        {g.checks.map((c, i) => (
          <ListRow
            key={c.key}
            divider={i > 0}
            title={c.label}
            subtitle={c.detail || undefined}
            right={<StatusChip label={c.status} tone={CHECK_TONE[c.status].tone} icon={CHECK_TONE[c.status].icon} size="sm" />}
          />
        ))}
      </SectionCard>

      <Card padded={false}>
        <ListRow
          icon="pen"
          title="Joint-liability pledge"
          subtitle={`${g.pledge.signed} of ${g.pledge.total} signed`}
          onPress={() => go(MFI_ROUTES.GROUP_PLEDGE)}
          chevron
        />
        <ListRow
          divider
          icon="clipboard"
          title="Training (CGT)"
          subtitle={`${g.cgt.done} of 3 sessions${g.cgt.grtDueBy ? ` · GRT by ${fromApiDate(g.cgt.grtDueBy)}` : ''}`}
          onPress={g.cgt.next ? () => go(MFI_ROUTES.CGT_SESSION) : undefined}
          chevron={!!g.cgt.next}
        />
        <ListRow
          divider
          icon="shieldCheck"
          title="Group Recognition Test (GRT)"
          subtitle={g.grt ? `${g.grt.status}${g.grt.scheduledFor ? ` · ${dayAndTime(g.grt.scheduledFor)}` : g.grt.proposedFor && g.grt.status === 'Requested' ? ` · proposed ${dayAndTime(g.grt.proposedFor)}` : ''}${g.grt.remarks ? ` · ${g.grt.remarks}` : ''}` : 'Not requested'}
          right={g.grt?.status === 'Passed' ? <StatusChip label="Passed" tone="success" icon="check" size="sm" /> : undefined}
        />
      </Card>

      <BottomSheet
        visible={adding}
        onClose={() => setAdding(false)}
        title={`Add members · ${g.name}`}
        footer={<AppButton title={picked.length ? `Add ${picked.length}` : 'Add'} disabled={!picked.length} loading={call('addMembers').loading} onPress={add} />}>
        {state.candidates.filter(c => !g.members.some(m => m.customerId === c.id)).map(c => {
          const on = picked.includes(c.id);
          return (
            <ListRow
              key={c.id}
              title={c.name}
              subtitle={problems[c.id] ?? [c.customerNo, c.amount ? formatINR(c.amount) : null].filter(Boolean).join(' · ')}
              tone={problems[c.id] ? 'danger' : undefined}
              right={<AppIcon name={on ? 'checkCircle' : 'dashed'} size={22} color={on ? themeColor.appColor : themeColor.textSubtle} />}
              onPress={() => setPicked(p => (on ? p.filter(x => x !== c.id) : [...p, c.id]))}
            />
          );
        })}
        {!state.candidates.length && !call('fetchCandidates').loading ? (
          <AppText variant="sm" tone="muted">No customers are ready: fill their loan application first.</AppText>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remove ${removing?.name ?? ''}`}
        footer={
          <AppButton
            variant="danger"
            title="Remove member"
            disabled={reason.trim().length < 5}
            loading={call('removeMember').loading}
            onPress={remove}
          />
        }>
        <AppTextInput title="Reason" required placeholder="5 to 200 letters" value={reason} onChangeText={setReason} maxLength={200} multiline />
      </BottomSheet>
    </ScreenLayout>
  );
};

export default ApiGroupView;
