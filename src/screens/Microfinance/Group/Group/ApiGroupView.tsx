import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppDropdown, AppText, AppTextInput, BottomSheet, Callout, Card, ListRow, NextStepCard,
  ScreenLayout, SectionCard, StatusChip, Toggle,
} from '../../../../components';
import { formatDate } from '../../../../components/AppDatePicker';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { canEditMembers, cgtMode, openChecks, waitingOnBranchManager } from '../../../../reduxSaga/Helper/group/groupHelper';
import { targetForScreen } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/group/groupSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { CgtSessionRecord, CheckStatus, GroupMember } from '../../../../reduxSaga/TypeRequest/group/groupTypes';
import { goToTab, stageProps, STEP, TABS } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError, useOpenNext } from '../../Onboarding/useOnboarding';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { useGroupApi } from '../../useStageApi';
import AddSheet from './AddSheet';
import VerifySheet from './VerifySheet';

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

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** "17/12/2026 · 10:00–11:00 · 60 min". */
const sessionWhen = (s: CgtSessionRecord) =>
  `${formatDate(new Date(s.startedAt))} · ${hhmm(s.startedAt)}–${hhmm(s.endedAt)} · ${Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60000)} min`;

/**
 * A server group (route param `groupId`): GET /groups/:id (29), refreshed whenever it comes into view.
 * Roles and the no-relatives tick save with PATCH (30); members are added (31) and removed with a reason (32) while Forming.
 * The primary follows the server's nextAction: add members, fix checks, pledge, CGT, request GRT, wait for the Branch Manager.
 */
const ApiGroupView = () => {
  const navigation = useNavigation<any>();
  const { groupId, add } = (useRoute<any>().params ?? {}) as { groupId: number; add?: boolean };
  const myId = useAppSelector(s => s.auth.user?.id);
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, group: state, call } = useGroupApi();
  const read = call('fetchGroup');
  const g = state.group?.id === groupId ? state.group : null;
  // A group just created opens with its list of who can join.
  const [adding, setAdding] = useState(!!add);
  const [checking, setChecking] = useState<number | null>(null);
  const [removing, setRemoving] = useState<GroupMember | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    dispatch(groupRequests.fetchGroup(groupId));
  }, [dispatch, groupId]);
  useFocusEffect(load);

  if (!g) return <FileGate title="Group" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the group" onRetry={load} />;

  // Members, roles and the rest belong to the center's own officer (NOT_CENTER_OFFICER for anyone else).
  const officer = g.center?.officer;
  const officerId = officer?.id;
  // Locked only when both ids are known and differ (a number and "20" are the same officer). Not knowing one is no reason to
  // lock the officer out of his own group: the server still refuses anyone else.
  const mine = officerId === undefined || officerId === null || myId === undefined || String(officerId) === String(myId);
  /** Shown under the grey buttons, so a locked group says why. */
  const lockedWhy = mine ? undefined : `Only ${officer?.name ?? 'the officer of this center'} can change this group's members.`;
  const editable = canEditMembers(g) && mine;
  const rolesOpen = mine && (g.status === 'Forming' || g.status === 'CGT');
  const memberOptions = g.members.map(m => ({ label: m.name, value: String(m.customerId) }));
  const leaderId = g.members.find(m => m.role === 'Leader')?.customerId;
  const secretaryId = g.members.find(m => m.role === 'Secretary')?.customerId;
  const waiting = waitingOnBranchManager(g);
  // HIDDEN: nothing of the training is shown, not even its log. OPTIONAL: the form is offered, the GRT does not wait for it.
  const training = cgtMode(g);
  const open = openChecks(g);

  const patch = (body: Parameters<typeof groupRequests.updateGroup>[0]) =>
    dispatch(groupRequests.updateGroup(body, { onError: onApiError }));

  const openAdd = () => setAdding(true);
  const onAdded = (ids: number[]) => {
    setAdding(false);
    toast.show(`${ids.length} added to ${g.name}`);
    // Joining puts the open customer's loan in this center and group: refresh her file.
    if (file && ids.includes(file.customer.id)) dispatch(onboardingRequests.getCustomer(file.customer.id));
  };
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
  /** A check of a member that is not done: her file, then the screen that completes it. */
  const openMemberAt = (customerId: number, screen: string) => {
    setChecking(null);
    dispatch(
      onboardingRequests.getCustomer(customerId, {
        onSuccess: res => {
          const { route, params } = targetForScreen(screen, res);
          navigation.navigate(route, params);
        },
        onError: onApiError,
      }),
    );
  };
  // The group may be opened from its center with no customer open: each member's row then leads to her confirmation.
  const passed = g.nextAction.key === 'done';
  const backToHub = () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true });
  // Members whose loan is still a Draft have not confirmed it yet. A server that does not say (no `application`) counts as not yet.
  const toConfirm = passed ? g.members.filter(m => !m.application || m.application.status === 'Draft') : [];
  const doneText = !passed ? undefined
    : toConfirm.length ? `${toConfirm.length} of ${g.members.length} loans to confirm · next: ${toConfirm[0].name}`
    : 'Every loan is confirmed and with the credit team.';
  let primary: ActionBarAction;
  switch (g.nextAction.key) {
    case 'add_members':
      primary = { label: 'Add members', icon: 'userPlus', onPress: openAdd, disabled: !editable || g.size.members >= g.size.max };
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
      // GRT passed: the next thing is each member's loan confirmation, never a bare "Refresh" (pull down refreshes).
      primary = isMember && toConfirm.some(m => m.customerId === file.customer.id)
        ? { label: 'Continue to confirmation', icon: 'arrowRight', onPress: () => openMember(file.customer.id) }
        : toConfirm.length
          ? { label: `Confirm ${toConfirm[0].name.split(' ')[0]}’s loan`, icon: 'arrowRight', onPress: () => openMember(toConfirm[0].customerId) }
          : { label: 'Home', icon: 'home', onPress: () => goToTab(navigation, TABS.HOME) };
      break;
    case 'fix_checks':
      primary = { label: 'Refresh checks', icon: 'refresh', onPress: load, loading: read.loading };
      break;
    default:
      primary = { label: 'Refresh', icon: 'refresh', onPress: load, loading: read.loading };
  }
  // The group stays as it is (Forming) while the officer onboards someone; it is under its center when he comes back.
  const newCustomer = () => {
    setAdding(false);
    navigation.navigate(MFI_ROUTES.NEW_CUSTOMER);
  };
  const home = () => goToTab(navigation, TABS.HOME);
  const missing = Math.max(0, g.size.min - g.size.members);
  const actions: ActionBarAction[] = [
    ...(isMember && g.nextAction.key !== 'done' ? [{ label: 'Application', icon: 'chevLeft' as const, onPress: backToHub }] : []),
    ...(g.nextAction.key === 'add_members' ? [{ label: 'Home', icon: 'home' as const, onPress: home }] : []),
    primary,
  ];

  return (
    <ScreenLayout
      title={g.name}
      subtitle={`${isMember ? `Step ${STEP.group} of 10 · ` : ''}${g.code ?? g.center?.name ?? ''} · ${g.status}`}
      stage={isMember ? stageProps(STEP.group) : undefined}
      onRefresh={load}
      refreshing={read.loading}
      footer={<ActionBar actions={actions} hint={lockedWhy ?? doneText ?? g.statusText} />}>
      {waiting ? (
        <NextStepCard state="waiting" who="Branch Manager" title={g.nextAction.text} description="The Branch Manager schedules and holds the GRT on the web panel. Pull to refresh later." />
      ) : (
        <NextStepCard title={g.nextAction.text} description={passed ? (toConfirm.length ? `${doneText}. Each member reads the KFS, gives an OTP and signs.` : doneText) : open[0] ? `${open[0].label}: ${open[0].detail || open[0].status}` : g.statusText} />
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
            onPress={passed ? () => openMember(m.customerId) : m.verify?.length ? () => setChecking(m.customerId) : undefined}
            chevron={passed || !!m.verify?.length}
            subtitle={[m.role, m.amount ? formatINR(m.amount) : null, m.frequency?.toLowerCase(), m.distanceM != null ? `${m.distanceM} m` : null].filter(Boolean).join(' · ')}
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {passed ? (
                  toConfirm.includes(m)
                    ? <StatusChip label="To confirm" tone="warning" icon="pen" size="sm" keepCase />
                    : <StatusChip label={m.application?.status ?? 'Confirmed'} tone="success" icon="check" size="sm" keepCase />
                ) : m.pledgeSigned ? <StatusChip label="Signed" tone="success" icon="check" size="sm" /> : null}
                {editable ? (
                  <AppButton variant="ghost" size="sm" icon="trash" title="Remove" onPress={() => setRemoving(m)} />
                ) : null}
              </View>
            }
          />
        ))}
        {!g.members.length ? <AppText variant="sm" tone="muted" style={{ padding: 14 }}>No members yet.</AppText> : null}
      </SectionCard>

      {/* Short of the minimum: say how many more, where they come from, and how to get someone who is not a customer yet. */}
      {editable && missing > 0 ? (
        <Callout
          tone="info"
          icon="userPlus"
          title={`${missing} more ${missing === 1 ? 'member' : 'members'} needed`}
          description="Tap Add members to pick from your customers who have a saved loan application. Someone is not your customer yet? Onboard her first (up to the loan application), then come back and add her.">
          {/* Home is in the footer, beside "Application". */}
          <View style={{ flexDirection: 'row', marginTop: 6 }}>
            <AppButton size="sm" variant="tonal" icon="userPlus" title="Onboard a new customer" onPress={newCustomer} />
          </View>
        </Callout>
      ) : null}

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
        {training !== 'HIDDEN' ? (
          <ListRow
            divider
            icon="clipboard"
            title={training === 'OPTIONAL' ? 'Training (CGT) · optional' : 'Training (CGT)'}
            subtitle={`${g.cgt.done} of 3 sessions${g.cgt.grtDueBy ? ` · GRT by ${fromApiDate(g.cgt.grtDueBy)}` : ''}`}
            onPress={g.cgt.next ? () => go(MFI_ROUTES.CGT_SESSION) : undefined}
            chevron={!!g.cgt.next}
          />
        ) : null}
        <ListRow
          divider
          icon="shieldCheck"
          title="Group Recognition Test (GRT)"
          subtitle={g.grt ? `${g.grt.status}${g.grt.scheduledFor ? ` · ${dayAndTime(g.grt.scheduledFor)}` : g.grt.proposedFor && g.grt.status === 'Requested' ? ` · proposed ${dayAndTime(g.grt.proposedFor)}` : ''}${g.grt.remarks ? ` · ${g.grt.remarks}` : ''}` : 'Not requested'}
          right={g.grt?.status === 'Passed' ? <StatusChip label="Passed" tone="success" icon="check" size="sm" /> : undefined}
        />
      </Card>

      {training !== 'HIDDEN' && g.cgt.sessions.length ? (
        <SectionCard title="CGT log" icon="clipboard" titleStyle="bold" flush meta={`${g.cgt.done} of 3 done`}>
          {g.cgt.sessions.map((s, i) => (
            <ListRow
              key={s.id}
              divider={i > 0}
              title={`CGT ${s.sessionNo}`}
              // Two lines: when, then who came and what was covered (the row shows at most two).
              subtitle={`${sessionWhen(s)}\n${[`${s.present} of ${s.total} present`, `${s.topics.length} topics`, s.conductedBy, s.testLocation ? 'test location' : null, s.entered?.offline ? 'filled in offline' : null, ...(s.entered?.warnings ?? []), s.notes].filter(Boolean).join(' · ')}`}
              right={<StatusChip label={s.status} tone={s.status === 'Done' ? 'success' : 'warning'} icon={s.status === 'Done' ? 'checkCircle' : 'alert'} size="sm" />}
            />
          ))}
        </SectionCard>
      ) : null}

      <AddSheet visible={adding} group={g} onClose={() => setAdding(false)} onAdded={onAdded} onOpenCustomer={openMember} onNewCustomer={newCustomer} />
      <VerifySheet member={g.members.find(m => m.customerId === checking) ?? null} onClose={() => setChecking(null)} onFix={openMemberAt} />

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
