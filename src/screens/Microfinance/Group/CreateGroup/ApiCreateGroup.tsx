import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppTextInput, Callout, Card, EmptyState, ListRow, NextStepCard, PartStepper, ScreenLayout, SkeletonList,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { formatINR } from '../../../../utils/format';
import { isSessionError } from '../../../../reduxSaga/Helper/apiHelper';
import { meetingLine, memberProblems } from '../../../../reduxSaga/Helper/groupHelper';
import { applicationLocked } from '../../../../reduxSaga/Helper/onboardingHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/groupSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { CustomerListItem } from '../../../../reduxSaga/TypeRequest/customersTypes';
import { Group } from '../../../../reduxSaga/TypeRequest/groupTypes';
import { goToTab, stageProps, STEP, TABS } from '../../const';
import { useDirty } from '../../Onboarding/hooks';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';
import { MAX_GROUP_SIZE, MIN_GROUP_SIZE } from '../const';

const PARTS = ['Name', 'Members'];

/** A row of the member list: a customer-list card, or the open customer. */
type Candidate = Pick<CustomerListItem, 'id' | 'name' | 'customerNo' | 'amount'>;

/**
 * Create a group in a center (route param `centerId`): name, then members.
 * "Create group" sends POST /centers/:id/groups (28), then POST /groups/:id/members (31), and opens the group,
 * where roles, the no-relatives tick, pledge, CGT and GRT follow. Members are customers with a saved loan application
 * and no group; the open customer is ticked first.
 */
const ApiCreateGroup = () => {
  const navigation = useNavigation<any>();
  const centerId: number = useRoute<any>().params?.centerId;
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, file, group, call } = useGroupApi();
  const center = useAppSelector(s => (s.center.center?.id === centerId ? s.center.center : s.center.centers.find(c => c.id === centerId)));
  // The open customer, when her loan is in this center and she has no group yet.
  const joining = file?.center?.id === centerId && !file.group && !applicationLocked(file) ? file : null;
  const candidatesCall = call('fetchCandidates');
  const creating = call('createGroup').loading || call('addMembers').loading;

  const [part, setPart] = useState(0);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<number[]>(joining ? [joining.customer.id] : []);
  const [problems, setProblems] = useState<Record<number, string>>({});
  const [created, setCreated] = useState<Group | null>(null);
  const { allowLeave } = useDiscardGuard(useDirty({ name, picked }) && !created);

  useEffect(() => {
    dispatch(groupRequests.fetchCandidates());
  }, [dispatch]);

  const stepBack = part > 0 ? () => setPart(0) : undefined;
  useStepBack(stepBack);

  // The open customer may not be in the list yet (it is paged); keep her first.
  const candidates: Candidate[] = [...group.candidates];
  if (joining && !candidates.some(c => c.id === joining.customer.id)) {
    const { id, name: fullName, customerNo } = joining.customer;
    candidates.unshift({ id, name: fullName, customerNo, amount: joining.loanApplication?.amount ?? null });
  }

  const toggle = (id: number) => {
    if (!picked.includes(id) && picked.length >= MAX_GROUP_SIZE) {
      toast.show(`A group can have at most ${MAX_GROUP_SIZE} members`, { tone: 'info' });
      return;
    }
    setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  };

  const open = (g: Group) => {
    allowLeave();
    navigation.replace(MFI_ROUTES.GROUP, { groupId: g.id });
  };

  const addMembers = (g: Group) =>
    dispatch(
      groupRequests.addMembers(picked, {
        onSuccess: res => {
          toast.show(`Group created · ${res.name}`);
          // Joining puts the open customer's loan in this group: read her file again.
          if (file && picked.includes(file.customer.id)) dispatch(onboardingRequests.getCustomer(file.customer.id));
          open(res);
        },
        onError: (e: ApiError) => {
          if (isSessionError(e)) return;
          // 31 refuses the whole call: show each customer's reason, the group stays (retry adds again).
          const list = memberProblems(e);
          setProblems(Object.fromEntries(list.map(p => [p.customerId, p.message ?? p.code])));
          if (!list.length) onApiError(e);
          else toast.show(e.message, { tone: 'danger' });
          setCreated(g);
        },
      }),
    );

  const create = () => {
    setProblems({});
    if (created) return addMembers(created);
    dispatch(
      groupRequests.createGroup(
        { centerId, name },
        {
          onSuccess: g => (picked.length ? addMembers(g) : open(g)),
          onError: (e: ApiError) => {
            if (isSessionError(e)) return;
            if (e.code === 'GROUP_NAME_TAKEN' || e.fields?.name) setPart(0);
            onApiError(e);
          },
        },
      ),
    );
  };

  const nameError = !name.trim() ? 'Enter the group name' : undefined;
  const footer =
    part === 0 ? (
      <ActionBar
        next={`Members · ${MIN_GROUP_SIZE} to ${MAX_GROUP_SIZE} people`}
        hint={nameError}
        actions={[{ label: 'Next: Members', disabled: !!nameError, onPress: () => setPart(1) }]}
      />
    ) : (
      <ActionBar
        next={`${name.trim()} · then roles, pledge, training and the GRT`}
        hint={picked.length < MIN_GROUP_SIZE ? `${picked.length} picked · a group needs ${MIN_GROUP_SIZE}; you can add more later` : `${picked.length} picked`}
        actions={[
          { label: 'Back', onPress: () => setPart(0) },
          { label: created ? 'Add members' : 'Create group', icon: 'users', disabled: !picked.length, loading: creating, onPress: create },
        ]}
      />
    );

  return (
    <ScreenLayout
      key={part}
      title="Create a group"
      subtitle={`Step ${STEP.group} of 10 · ${center?.name ?? 'Center'}`}
      stage={stageProps(STEP.group)}
      closeIcon
      onBack={stepBack}
      footer={footer}>
      <Card>
        <PartStepper parts={PARTS} current={part} onPress={i => (i === 0 || !nameError ? setPart(i) : undefined)} />
      </Card>
      {part === 0 ? (
        <>
          <NextStepCard title="Give the group a name" description={`It meets at ${center?.name ?? 'this center'}${center ? ` · ${meetingLine(center)}` : ''}.`} />
          <AppTextInput
            title="Group name"
            required
            placeholder="e.g. Durga Mahila"
            value={name}
            onChangeText={n => {
              setName(n);
              setCreated(null);
            }}
            helperText="Members in a group should live close together and trust each other."
          />
        </>
      ) : (
        <>
          <NextStepCard
            title="Pick the members"
            description="Customers with a saved loan application at the center's frequency, in no other group."
          />
          {candidatesCall.error && !candidatesCall.loading ? (
            <Callout
              tone="danger"
              icon="alert"
              title="Could not load the customers"
              description={candidatesCall.error.message}
              action={{ label: 'Retry', onPress: () => dispatch(groupRequests.fetchCandidates()) }}
            />
          ) : null}
          {candidatesCall.loading && !candidates.length ? (
            <SkeletonList count={4} />
          ) : candidates.length ? (
            <Card padded={false}>
              {candidates.map((c, i) => {
                const on = picked.includes(c.id);
                return (
                  <ListRow
                    key={c.id}
                    divider={i > 0}
                    title={c.name}
                    subtitle={problems[c.id] ?? [c.customerNo, c.amount ? formatINR(c.amount) : null].filter(Boolean).join(' · ')}
                    tone={problems[c.id] ? 'danger' : undefined}
                    right={
                      <AppIcon
                        name={on ? 'checkCircle' : 'dashed'}
                        size={22}
                        color={on ? themeColor.appColor : themeColor.textSubtle}
                      />
                    }
                    onPress={() => toggle(c.id)}
                  />
                );
              })}
            </Card>
          ) : (
            <EmptyState
              icon="users"
              title="No customers ready"
              description="Fill a loan application first; then the customer can join a group."
              action={{ label: 'Go to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }}
            />
          )}
        </>
      )}
    </ScreenLayout>
  );
};

export default ApiCreateGroup;
