import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppDatePicker, AppDropdown, AppIcon, AppText, BottomSheet, Card, NextStepCard, ScreenLayout, StatusChip,
} from '../../../../common/components';
import { parseDate } from '../../../../common/components/AppDatePicker';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { BRANCH_MANAGER, OFFICER } from '../../mock';
import { GRT_TIMES, GRT_WINDOW, LAXMI } from '../const';
import { approveGroup, getVerification, requestGrt, useCreatedGroups, useVerifications } from '../groupStore';
import { isVerified } from '../verification';
import { FAILED, GrtRequestItem, REQUESTS, RequestStatus, slotLabel, summaryLine } from './const';
import { styles as s } from './styles';

/**
 * Branch Manager view. Route param `group` (a group made on the phone, sent here by "Request GRT") puts that group in focus:
 * the one primary button follows it (start its GRT, then approve it). Without it the focus is the demo Laxmi JLG-2.
 * A passed GRT is not an approval yet: the Branch Manager approves the group, and only then can it join a center.
 */
const STATUS_CHIP = {
  requested: { label: 'Requested', tone: 'warning', icon: 'clock' },
  scheduled: { label: 'GRT scheduled', tone: 'warning', icon: 'clock' },
  passed: { label: 'GRT passed', tone: 'success', icon: 'shieldCheck' },
  approved: { label: 'Approved', tone: 'success', icon: 'checkCircle' },
  failed: { label: 'GRT not passed', tone: 'danger', icon: 'xOct' },
} as const;

const GrtRequestsScreen = () => {
  const navigation = useNavigation<any>();
  const focusId: string | undefined = useRoute<any>().params?.group;
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const created = useCreatedGroups();
  useVerifications();
  const [edits, setEdits] = useState<Record<string, Partial<GrtRequestItem>>>({});
  const [editing, setEditing] = useState<GrtRequestItem | null>(null);
  const [draft, setDraft] = useState({ date: '', time: '' });

  const fromStore: GrtRequestItem[] = created
    .filter(g => g.grt !== 'none')
    .map(g => ({
      id: g.id,
      group: g.name,
      centre: 'Not in a center yet',
      date: g.grtDate ?? '',
      time: g.grtTime ?? '',
      detail: `${g.members.length} members · CGT ${g.cgtDone} of 3`,
      summary: summaryLine(g.members.filter(m => isVerified(getVerification(m.appId))).length, g.members.length),
      status: g.approvedBy ? 'approved' : (g.grt as RequestStatus),
      created: true,
    }));
  // Slots are confirmed on this screen; a passed or approved group keeps the status the store gives it.
  const requests = [...REQUESTS, ...fromStore].map(r => ({
    ...r,
    ...(r.created ? {} : edits[r.id]),
    status: r.created && r.status !== 'requested' ? r.status : edits[r.id]?.status ?? r.status,
  }));
  const confirmed = requests.filter(r => r.status === 'scheduled').length;
  const open = requests.filter(r => r.status === 'requested' || r.status === 'scheduled');
  const focus = fromStore.find(r => r.id === focusId);
  const focusStatus = requests.find(r => r.id === focus?.id)?.status;

  const startReschedule = (r: GrtRequestItem) => {
    setDraft({ date: r.date, time: r.time });
    setEditing(r);
  };
  const confirm = (id: string) => {
    setEdits(cur => ({ ...cur, [id]: { ...cur[id], status: 'scheduled' } }));
    toast.show('Slot confirmed · officer notified (demo)');
  };
  const saveReschedule = () => {
    if (editing?.created) requestGrt(editing.id, draft.date, draft.time);
    setEdits(cur => ({ ...cur, [editing?.id ?? '']: { ...(editing?.created ? {} : draft), status: 'scheduled' } }));
    setEditing(null);
    toast.show('GRT rescheduled · officer notified (demo)');
  };
  const approve = (id: string) => {
    const g = created.find(x => x.id === id)!;
    approveGroup(id, { name: BRANCH_MANAGER.name, at: slotLabel(parseDate(g.grtDate ?? '') ?? new Date(), '').split(' · ')[0].slice(4) });
    toast.show(`${g.name} approved · it can join a center now`);
  };
  const startGrt = (id?: string) => navigation.navigate(MFI_ROUTES.GRT_CONDUCT, id ? { group: id } : undefined);

  // The one primary button follows the focus group: start its test, approve it, then back to the group.
  const primary =
    focus && focusStatus === 'passed'
      ? { label: `Approve group · ${focus.group}`, next: 'Then the group can join a center', hint: 'The group passed its GRT', onPress: () => approve(focus.id) }
      : focus && (focusStatus === 'approved' || focusStatus === 'failed')
        ? { label: 'Back to group', next: focus.group, hint: focusStatus === 'approved' ? 'Approved · assign it to a center' : 'GRT not passed · retrain and ask again', onPress: () => navigation.popTo(MFI_ROUTES.GROUP, { group: focus.id }, { merge: true }) }
        : { label: `Start GRT · ${focus?.group ?? LAXMI.name}`, next: `GRT conduct · ${focus?.group ?? LAXMI.name}`, hint: 'Opens at the center · needs internet to submit', onPress: () => startGrt(focus?.id) };

  return (
    <ScreenLayout
      title="GRT requests"
      subtitle={`${BRANCH_MANAGER.name} · ${OFFICER.branch}`}
      banner={
        <View style={s.role}>
          <StatusChip label="Branch Manager view" tone="review" icon="shieldCheck" size="lg" />
          <AppText variant="xs" tone="muted" style={s.roleText} numberOfLines={1}>shown only with this role · same app</AppText>
        </View>
      }
      footer={<ActionBar next={primary.next} hint={primary.hint} actions={[{ label: primary.label, onPress: primary.onPress }]} />}>
      <NextStepCard
        title={
          focusStatus === 'passed'
            ? `Approve ${focus?.group}`
            : confirmed < open.length
              ? 'Confirm each slot, then start the test'
              : 'All slots confirmed · start the test at the center'
        }
        description={
          focusStatus === 'passed'
            ? 'The group passed its Group Recognition Test (GRT). Approving it lets the field officer assign it to a center.'
            : 'GRT = Group Recognition Test. Confirm or reschedule the time each group asked for, then run the test with the group.'
        }
        progress={{ done: confirmed, total: open.length, label: `${confirmed} of ${open.length} slots confirmed` }}
      />
      {requests.map(r => {
        const scheduled = r.status === 'scheduled';
        const waiting = r.status === 'requested';
        const chip = STATUS_CHIP[r.status];
        const own = r.created && r.id !== focus?.id; // the focus group's step is the footer button
        return (
          <Card key={r.id}>
            <View style={s.head}>
              <View style={s.headText}>
                <AppText variant="h2">{r.group}</AppText>
                <AppText variant="xs" tone="muted">{r.centre} · {OFFICER.name}</AppText>
              </View>
              <StatusChip label={chip.label} tone={chip.tone} icon={chip.icon} />
            </View>
            <View style={s.slotRow}>
              <StatusChip label={slotLabel(parseDate(r.date) ?? new Date(), r.time)} tone="warning" icon="calendar" keepCase />
              <AppText variant="xs" style={s.detail}>{r.detail}</AppText>
            </View>
            <AppText variant="xs" tone="muted">{r.summary}</AppText>
            {waiting ? (
              <View style={s.actions}>
                <AppButton variant="secondary" size="sm" icon="calendar" title="Reschedule" onPress={() => startReschedule(r)} />
                <AppButton variant="tonal" size="sm" icon="check" title="Confirm slot" onPress={() => confirm(r.id)} />
              </View>
            ) : null}
            {own && scheduled ? (
              <View style={s.actions}>
                <AppButton variant="tonal" size="sm" icon="users" title="Start GRT" onPress={() => startGrt(r.id)} />
              </View>
            ) : null}
            {own && r.status === 'passed' ? (
              <View style={s.actions}>
                <AppButton variant="tonal" size="sm" icon="shieldCheck" title="Approve group" onPress={() => approve(r.id)} />
              </View>
            ) : null}
          </Card>
        );
      })}

      <Card onPress={() => navigation.navigate(MFI_ROUTES.GRT_CONDUCT, { scenario: 'fail', result: true })}>
        <View style={s.head}>
          <View style={s.headText}>
            <AppText variant="h2">{FAILED.group}</AppText>
            <AppText variant="xs" tone="muted">{FAILED.centre} · {OFFICER.name}</AppText>
          </View>
          <StatusChip label="GRT failed" tone="danger" icon="xOct" />
        </View>
        <View style={s.slotRow}>
          <StatusChip label={FAILED.slot} tone="danger" icon="calendar" keepCase />
          <AppText variant="xs" style={s.detail}>{FAILED.detail}</AppText>
        </View>
      </Card>

      <View style={s.rule}>
        <AppIcon name="shield" size={16} color={themeColor.textMuted} />
        <AppText variant="caption" tone="muted" style={s.ruleText}>
          You can’t run a GRT for a group you trained or a customer you onboarded.
        </AppText>
      </View>

      <BottomSheet
        visible={!!editing}
        onClose={() => setEditing(null)}
        title="Reschedule GRT"
        meta={editing?.group}
        footer={<AppButton variant="primary" size="lg" title="Save new slot" onPress={saveReschedule} />}>
        <AppDatePicker
          title="New date"
          value={draft.date}
          onChange={date => setDraft(d => ({ ...d, date }))}
          minDate={GRT_WINDOW.min}
          maxDate={GRT_WINDOW.max}
        />
        <AppDropdown title="Time" value={draft.time} options={GRT_TIMES} onSelect={time => setDraft(d => ({ ...d, time }))} />
      </BottomSheet>
    </ScreenLayout>
  );
};

export default GrtRequestsScreen;
