import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, Card, IconName, InfoNote, NextStepCard, ScreenLayout, SectionCard, StatusChip, Toggle,
} from '../../../../../components';
import { MFI_ROUTES } from '../../../../../utils/const';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { useToast } from '../../../../../utils/provider/toastProvider';
import { useDialog } from '../../../../../utils/provider/dialogProvider';
import { formatINR } from '../../../../../utils/format';
import { stageProps, STEP } from '../../../const';
import AddMembers from '../../AddMembers';
import { Candidate } from '../../AddMembers/types';
import AssignCenter from '../../AssignCenter';
import { CGT_SESSIONS, MAX_GROUP_SIZE, MIN_GROUP_SIZE, stepLine } from '../../const';
import GroupSetupSteps from '../../GroupSetupSteps';
import { SetupFacts, StepId, currentStep } from '../../GroupSetupSteps/const';
import { getVerification, useVerifications } from '../../groupStore';
import IconLine from '../../IconLine';
import MemberRow from '../../MemberRow';
import MemberVerification, { VerifyChip } from '../../MemberVerification';
import { isVerified } from '../../verification';
import { getStyles } from './styles';
import { GroupModel } from './types';

type NextCard = { state: 'now' | 'waiting' | 'done'; title: string; description: string; who?: string; progress?: { done: number; total: number; label: string } };
type Step = { label: string; icon: IconName; next: string; hint?: string; go: () => void; card: NextCard };

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * The Group screen (stage 5), for a demo group or one made on the phone. The primary button is always the next of the
 * 8 setup steps (name, members, verify, roles, pledge, training, Branch Manager test, center); the NextStepCard names the same
 * step, `GroupSetupSteps` shows all 8, and every open line of the requirements list takes you to its fix.
 */
const GroupView: React.FC<{ model: GroupModel }> = ({ model: g }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { confirm } = useDialog();
  useVerifications();
  const [attested, setAttested] = useState(true);
  const [adding, setAdding] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [verifying, setVerifying] = useState<string>();

  const size = g.members.length;
  const signed = g.members.filter(m => m.signed).length;
  const unverified = g.members.filter(m => !isVerified(getVerification(m.key)));
  const facts: SetupFacts = {
    size,
    verified: size - unverified.length,
    hasRoles: ['Leader', 'Secretary'].every(r => g.members.some(m => m.role === r)),
    signed,
    cgtDone: g.cgtDone,
    grt: g.grt,
    approved: !!g.approved,
    assigned: !!g.center,
  };
  const pledgeDone = size >= MIN_GROUP_SIZE && signed >= size;
  const trained = g.cgtDone >= CGT_SESSIONS;
  const now = currentStep(facts)?.id;
  const verifyVm = g.members.find(m => m.key === verifying);

  const openPledge = () => navigation.navigate(MFI_ROUTES.GROUP_PLEDGE, { group: g.param, pledge: g.pledgeParam });
  const startCgt = (no: number) => navigation.navigate(MFI_ROUTES.CGT_SESSION, { group: g.param, no });
  const requestGrt = () => navigation.navigate(MFI_ROUTES.GRT_REQUEST, { group: g.param });
  const verifyFirst = () => (unverified[0] ? setVerifying(unverified[0].key) : info('All members are verified · tap a member to see the checks'));
  const info = (text: string) => toast.show(text, { tone: 'info' });
  const addMembers = (n: number, picked: Candidate[]) => {
    g.addMembers(picked);
    toast.show(n === 1 ? '1 member added' : `${n} members added`);
  };
  const confirmRemove = async (key: string, name: string) => {
    const ok = await confirm({
      title: `Remove ${name}?`,
      message: 'She leaves the group and must be added again to rejoin.',
      confirmLabel: 'Remove',
      tone: 'danger',
      icon: 'userX',
    });
    if (ok) {
      g.removeMember?.(key);
      toast.show(`${name} removed from ${g.name}`);
    }
  };
  const canRemove = (role: string) => !!g.removeMember && role === 'Member' && (g.grt === 'none' || g.grt === 'failed') && !g.center;

  // Why the group can not be sent to the Branch Manager yet (undefined = it can).
  const grtGate = !trained
    ? 'GRT opens after CGT 3'
    : size < MIN_GROUP_SIZE
      ? `Add ${plural(MIN_GROUP_SIZE - size, 'more member')} first`
      : !pledgeDone
        ? 'GRT opens after the pledge is signed'
        : unverified.length
          ? `Verify all members first: ${unverified.length} left`
          : undefined;
  const grtTap = () => (grtGate ? info(grtGate) : g.grt === 'none' || g.grt === 'failed' ? requestGrt() : info(`GRT is with the Branch Manager · ${g.grtSlot}`));

  const withBm = g.grt === 'requested' || g.grt === 'passed';
  const confirmLoan: Step = {
    label: 'Confirm loan',
    icon: 'pen',
    next: `Step ${STEP.confirm} of 10 · Loan confirmation`,
    hint: withBm && !g.approved ? (g.grt === 'passed' ? 'Waiting for the Branch Manager’s approval' : `GRT is with the Branch Manager · ${g.grtSlot}`) : undefined,
    go: () => navigation.navigate(MFI_ROUTES.KFS),
    card: { state: 'now', title: 'Confirm the loan with the customer', description: `${g.name} is active${g.center ? ` in ${g.center}` : ''}. Read the Key Fact Statement with the customer next.` },
  };

  // The one required step right now.
  const step: Step =
    now === 'members' || now === 'name' || now === 'roles'
      ? {
          label: 'Add members',
          icon: 'userPlus',
          next: `A group has ${MIN_GROUP_SIZE} to ${MAX_GROUP_SIZE} members · ${g.name}`,
          go: () => setAdding(true),
          card: {
            state: 'now',
            title: `Add ${plural(MIN_GROUP_SIZE - size, 'more member')}`,
            description: `A group needs at least ${MIN_GROUP_SIZE} members who live close together.`,
            progress: { done: size, total: MIN_GROUP_SIZE, label: `${size} of ${MIN_GROUP_SIZE} members` },
          },
        }
      : now === 'verify'
        ? {
            label: `Verify members (${unverified.length} left)`,
            icon: 'shieldCheck',
            next: 'Aadhaar, live photo, house photo, ID proof and credit check · every member',
            go: verifyFirst,
            card: {
              state: 'now',
              title: 'Verify every member',
              description: 'Each member needs 5 checks before the Branch Manager can test the group. Tap a member to complete them.',
              progress: { done: size - unverified.length, total: size, label: `${size - unverified.length} of ${size} members verified` },
            },
          }
        : now === 'training'
          ? {
              label: `Start CGT ${g.cgtDone + 1}`,
              icon: 'users',
              next: `CGT ${g.cgtDone + 1} of ${CGT_SESSIONS} · ${g.name}`,
              go: () => startCgt(g.cgtDone + 1),
              card: {
                state: 'now',
                title: `Run training session CGT ${g.cgtDone + 1}`,
                description: 'CGT = Continuous Group Training: 3 short sessions on 3 days before the group test.',
                progress: { done: g.cgtDone, total: CGT_SESSIONS, label: `CGT ${g.cgtDone} of ${CGT_SESSIONS} done` },
              },
            }
          : now === 'pledge'
            ? {
                label: `Collect pledge signatures (${signed} of ${size})`,
                icon: 'pen',
                next: 'Group pledge · every member signs',
                go: openPledge,
                card: {
                  state: 'now',
                  title: 'Collect pledge signatures',
                  description: 'Every member signs or gives a thumbprint to promise to repay together.',
                  progress: { done: signed, total: size, label: `${signed} of ${size} signed` },
                },
              }
            : now === 'test' && !withBm
              ? {
                  label: 'Request GRT',
                  icon: 'send',
                  next: 'Send to the Branch Manager · GRT request',
                  go: requestGrt,
                  card: {
                    state: 'now',
                    title: g.grt === 'failed' ? 'Ask for a new group test (GRT)' : 'Send the group to the Branch Manager',
                    description:
                      g.grt === 'failed'
                        ? 'The group did not pass its test. Retrain, then ask again.'
                        : 'GRT = Group Recognition Test. The Branch Manager tests the group; you pick a day and time.',
                  },
                }
              : now === 'test'
                ? {
                    // Nothing for the officer to do until the Branch Manager approves: back to the application.
                    label: 'Back to application',
                    icon: 'file',
                    next: 'Loan confirmation unlocks after the approval',
                    hint: confirmLoan.hint,
                    go: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, { progress: 'later' }, { pop: true, merge: true }),
                    card: {
                      state: 'waiting',
                      who: 'Branch Manager',
                      title: g.grt === 'passed' ? 'Waiting · Branch Manager approves the group' : 'Waiting · Branch Manager confirms the GRT slot',
                      description: `GRT slot: ${g.grtSlot}. The loan is confirmed once the Branch Manager approves the group.`,
                    },
                  }
                : now === 'center'
                  ? {
                      label: 'Assign to a center',
                      icon: 'mapPin',
                      next: 'The group joins the center and becomes active',
                      go: () => setAssigning(true),
                      card: {
                        state: 'now',
                        title: `Assign ${g.name} to a center`,
                        description: `${g.approved?.name} approved the group. Pick the village center where it will meet.`,
                      },
                    }
                  : confirmLoan;

  const status =
    now === 'members' || now === 'name' || now === 'roles'
      ? ({ label: 'Forming', tone: 'info', icon: 'activity' } as const)
      : now === 'verify'
        ? ({ label: `Verify ${unverified.length} left`, tone: 'warning', icon: 'alert' } as const)
        : now === 'training'
          ? ({ label: `CGT ${g.cgtDone} of ${CGT_SESSIONS}`, tone: 'info', icon: 'activity' } as const)
          : now === 'pledge'
            ? ({ label: `Pledge ${signed} of ${size}`, tone: 'warning', icon: 'pen' } as const)
            : now === 'test'
              ? g.grt === 'requested'
                ? ({ label: 'GRT scheduled', tone: 'warning', icon: 'clock' } as const)
                : g.grt === 'passed'
                  ? ({ label: 'GRT passed', tone: 'success', icon: 'shieldCheck' } as const)
                  : g.grt === 'failed'
                    ? ({ label: 'GRT not passed', tone: 'danger', icon: 'xOct' } as const)
                    : ({ label: 'Ready for GRT', tone: 'info', icon: 'calendar' } as const)
              : now === 'center'
                ? ({ label: 'Approved', tone: 'success', icon: 'shieldCheck' } as const)
                : ({ label: 'Active', tone: 'success', icon: 'checkCircle' } as const);
  const grtLine = !trained
    ? 'GRT by Branch Manager · after CGT 3'
    : size < MIN_GROUP_SIZE
      ? 'GRT by Branch Manager · after you add members'
      : !pledgeDone
        ? 'GRT by Branch Manager · after the pledge is signed'
        : unverified.length
          ? 'GRT by Branch Manager · after every member is verified'
          : g.grt === 'none'
            ? 'GRT by Branch Manager · not requested yet'
            : g.grt === 'requested'
              ? `GRT by Branch Manager · ${g.grtSlot}`
              : g.grt === 'failed'
                ? 'GRT not passed · ask the Branch Manager again'
                : g.approved
                  ? `Approved by ${g.approved.name} · ${g.approved.at}`
                  : 'GRT passed · waiting for approval';

  // The requirements: what the group still needs comes first and each open line takes you to its fix.
  const needs: { id: string; label: string; ok: boolean; fix?: () => void }[] = [
    { id: 'members', label: `${size} members · need ${MIN_GROUP_SIZE} to ${MAX_GROUP_SIZE}`, ok: size >= MIN_GROUP_SIZE, fix: () => setAdding(true) },
    { id: 'verified', label: `All members verified (${size - unverified.length} of ${size})`, ok: unverified.length === 0, fix: verifyFirst },
    { id: 'relatives', label: 'No close relatives', ok: attested, fix: () => info('Tick the no-relatives confirmation below') },
    ...(g.staleReport ? [{ id: 'report', label: g.staleReport, ok: false, fix: () => info('Credit report refresh requested (demo)') }] : []),
    { id: 'cgt', label: `Training · CGT ${g.cgtDone} of ${CGT_SESSIONS}`, ok: trained, fix: () => startCgt(g.cgtDone + 1) },
    { id: 'pledge', label: `Pledge ${signed} of ${size}`, ok: pledgeDone, fix: openPledge },
    { id: 'grt', label: g.grt === 'passed' ? 'GRT passed' : g.grt === 'requested' ? 'GRT requested' : g.grt === 'failed' ? 'GRT not passed' : 'GRT not requested yet', ok: g.grt === 'passed' || g.grt === 'requested', fix: grtTap },
    {
      id: 'approval',
      label: g.approved ? `Approved by ${g.approved.name} · ${g.approved.at}` : 'Approved by the Branch Manager',
      ok: !!g.approved,
      fix: () => info('The Branch Manager approves the group after a passed GRT'),
    },
    ...g.checks.map(c => ({ id: c.label, label: c.label, ok: c.ok })),
  ];
  const sorted = [...needs.filter(n => !n.ok), ...needs.filter(n => n.ok)];

  // Training chips: the next CGT opens its session, the GRT chip opens the request once the group is ready.
  const chips: { label: string; done: boolean; onPress?: () => void }[] = [
    ...Array.from({ length: CGT_SESSIONS }, (_, i) => ({
      label: `CGT ${i + 1}`,
      done: i < g.cgtDone,
      onPress: i === g.cgtDone ? () => startCgt(i + 1) : () => info(`Finish CGT ${i} first`),
    })),
    { label: 'GRT', done: !!g.approved, onPress: grtTap },
  ];

  const onStep = (id: StepId) => {
    if (id === 'members') setAdding(true);
    else if (id === 'verify') verifyFirst();
    else if (id === 'pledge') openPledge();
    else if (id === 'training') (trained ? info('Training is complete · CGT 3 of 3') : startCgt(g.cgtDone + 1));
    else if (id === 'test') grtTap();
    else if (id === 'center') setAssigning(true);
  };

  return (
    <ScreenLayout
      title="Group formation"
      subtitle={stepLine(g.context)}
      stage={stageProps(STEP.group)}
      headerRight={[{ icon: 'more', onPress: () => toast.show('More options coming soon', { tone: 'info' }) }]}
      footer={
        <ActionBar
          next={step.next}
          hint={attested ? step.hint : 'Confirm the no-relatives check first'}
          actions={[{ label: step.label, icon: step.icon, disabled: !attested, onPress: step.go }]}
        />
      }>
      <NextStepCard {...step.card} />
      <GroupSetupSteps facts={facts} onStep={onStep} />
      <View style={s.titleRow}>
        <View style={s.titleText}>
          <AppText variant="h" style={s.name}>{g.name}</AppText>
          <AppText variant="xs" tone="muted">
            Joint liability group · {size === 5 ? '5 of 5 members' : plural(size, 'member')}
          </AppText>
        </View>
        <StatusChip {...status} />
      </View>

      <Card padded={false}>
        {g.members.map((m, i) => (
          <MemberRow
            key={m.key}
            name={m.name}
            divider={i > 0}
            onPress={() => setVerifying(m.key)}
            subtitle={
              <AppText variant="xs" tone="muted" num>
                {m.role === 'Member' ? 'Member' : <AppText variant="xs" style={s.role}>{m.role}</AppText>}
                {` · ${formatINR(m.amount)} · ${m.signed ? 'Signed' : 'Pledge pending'}${m.cbPending ? ' · report refresh due' : ''}`}
              </AppText>
            }
            right={
              <View style={s.rowRight}>
                <VerifyChip memberKey={m.key} />
                {canRemove(m.role) ? (
                  <Pressable style={s.remove} onPress={() => confirmRemove(m.key, m.name)} accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`}>
                    <AppIcon name="trash" size={13} color={themeColor.tone.danger.fg} />
                    <AppText variant="xs" bold tone="danger">Remove</AppText>
                  </Pressable>
                ) : null}
              </View>
            }
          />
        ))}
        <Pressable style={s.addRow} onPress={() => setAdding(true)} accessibilityRole="button">
          <AppIcon name="plus" size={18} />
          <AppText variant="sm" bold style={s.addLabel}>Add members</AppText>
          <AppText variant="xs" tone="muted">up to {MAX_GROUP_SIZE} · within 1 km</AppText>
        </Pressable>
      </Card>

      <SectionCard title="Requirements" icon="clipboard" titleStyle="bold" meta={`${needs.filter(n => n.ok).length} of ${needs.length}`}>
        <View style={s.checks}>
          {sorted.map(n => (
            <IconLine key={n.id} label={n.label} icon={n.ok ? 'check' : 'alert'} tone={n.ok ? 'success' : 'warning'} onPress={n.ok ? undefined : n.fix} />
          ))}
        </View>
        <Toggle
          label="I confirmed no two members are close relatives"
          value={attested}
          onValueChange={setAttested}
          error={attested ? undefined : 'Required to continue'}
        />
      </SectionCard>

      <SectionCard title="Training & group test" icon="users" titleStyle="bold">
        <View style={s.trainingRow}>
          {chips.map(c => {
            const chip = <StatusChip label={c.label} tone={c.done ? 'success' : 'info'} icon={c.done ? 'check' : 'calendar'} size="lg" />;
            return c.done ? (
              <View key={c.label} style={s.trainingChip}>{chip}</View>
            ) : (
              <Pressable key={c.label} style={s.trainingChip} onPress={c.onPress} accessibilityRole="button">{chip}</Pressable>
            );
          })}
        </View>
        <AppText variant="xs" style={s.grtLine}>{grtLine}</AppText>
        <InfoNote>CGT = Continuous Group Training. GRT = Group Recognition Test, run by the Branch Manager.</InfoNote>
      </SectionCard>

      <SectionCard
        title="Center"
        icon="mapPin"
        titleStyle="bold"
        meta={g.center ? <StatusChip label="Active" tone="success" icon="checkCircle" size="sm" /> : <StatusChip label="Not in a center yet" dashed size="sm" />}>
        {g.center ? (
          <AppText variant="sm">{`${g.name} meets in ${g.center}.`}</AppText>
        ) : (
          <>
            <View style={s.reasons}>
              <IconLine label={unverified.length ? `Members verified · ${unverified.length} left` : 'All members verified'} icon={unverified.length ? 'alert' : 'check'} tone={unverified.length ? 'warning' : 'success'} />
              <IconLine
                label={g.approved ? `Approved by ${g.approved.name}` : g.grt === 'requested' || g.grt === 'passed' ? 'Waiting for the Branch Manager’s approval' : 'Branch Manager approval · after the group test'}
                icon={g.approved ? 'check' : 'clock'}
                tone={g.approved ? 'success' : 'warning'}
              />
            </View>
            <AppButton variant="secondary" icon="mapPin" title="Choose a center" disabled={!g.approved} onPress={() => setAssigning(true)} />
          </>
        )}
      </SectionCard>

      <AddMembers visible={adding} onClose={() => setAdding(false)} onAdd={addMembers} groupName={g.name} memberCount={size} exclude={g.exclude} />
      <MemberVerification visible={!!verifyVm} onClose={() => setVerifying(undefined)} memberKey={verifyVm?.key ?? ''} name={verifyVm?.name ?? ''} distanceM={verifyVm?.distanceM} />
      <AssignCenter visible={assigning} onClose={() => setAssigning(false)} groupName={g.name} memberCount={size} onAssign={g.assign} />
    </ScreenLayout>
  );
};

export default GroupView;
