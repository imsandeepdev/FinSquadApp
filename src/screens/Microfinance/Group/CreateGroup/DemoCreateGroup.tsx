import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppText, AppTextInput, Card, ChipGroup, Eyebrow, ListRow, NextStepCard, PartStepper, ScreenLayout, SuccessBurst,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { useToast } from '../../../../utils/provider/toastProvider';
import { goToTab, stageProps, STEP, TABS } from '../../const';
import { useCelebrate, useDirty } from '../../Onboarding/hooks';
import { MAX_GROUP_SIZE, MIN_GROUP_SIZE, stepLine } from '../const';
import { createGroup, useCreatedGroups } from '../groupStore';
import MembersPart from './MembersPart';
import RolesPart from './RolesPart';
import SelectedStrip from './SelectedStrip';
import { PARTS, nameError, plannedCenterOf, readyCustomers, suggestNames, usedNames } from './const';
import { styles as s } from './styles';

/**
 * Create a group (stage 5, step 1 of 8) in three parts: Name, Members, Roles (the last part ends with a review and "Create group").
 * A group joins no center until the Branch Manager approves it, so there is no center to choose here; the optional route
 * param `centerCode` (from a center screen) only shows as a "planned center" hint. Header back and Android back step to the
 * previous part first; leaving a half-made group asks to discard. Creating hands the new group to `groupStore` and opens it.
 */
const CreateGroupScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const planned = plannedCenterOf(useRoute<any>().params?.centerCode);
  const created = useCreatedGroups();
  const [part, setPart] = useState(0);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [leaderId, setLeader] = useState<string>();
  const [secretaryId, setSecretary] = useState<string>();
  const { allowLeave } = useDiscardGuard(useDirty({ name, picked, leaderId, secretaryId }));
  const { celebrating, celebrate } = useCelebrate();

  const used = usedNames(created);
  const suggestions = suggestNames(used);
  const err = nameError(name, used);
  const customers = readyCustomers(created);
  const members = picked.flatMap(id => customers.filter(c => c.appId === id));
  // Someone removed from the group in part 2 no longer holds a role.
  const leader = picked.includes(leaderId ?? '') ? leaderId : undefined;
  const secretary = picked.includes(secretaryId ?? '') ? secretaryId : undefined;
  const missingRole = !leader ? 'a Leader' : !secretary ? 'a Secretary' : undefined;

  const stepBack = part > 0 ? () => setPart(p => p - 1) : undefined;
  useStepBack(stepBack);

  const toggle = (id: string) => {
    if (!picked.includes(id) && picked.length >= MAX_GROUP_SIZE) {
      return toast.show(`A group can have at most ${MAX_GROUP_SIZE} members`, { tone: 'info' });
    }
    setPicked(picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id]);
  };

  const setMany = (ids: string[], on: boolean) => {
    const next = on ? [...picked, ...ids.filter(id => !picked.includes(id))] : picked.filter(id => !ids.includes(id));
    setPicked(next.slice(0, MAX_GROUP_SIZE));
    if (next.length > MAX_GROUP_SIZE) toast.show(`A group can have at most ${MAX_GROUP_SIZE} members`, { tone: 'info' });
  };

  // A person holds one role only: choosing them for one role frees the other.
  const chooseLeader = (id: string) => {
    setLeader(id);
    if (secretaryId === id) setSecretary(undefined);
  };
  const chooseSecretary = (id: string) => {
    setSecretary(id);
    if (leaderId === id) setLeader(undefined);
  };

  const create = () => {
    allowLeave();
    const groupName = name.trim();
    const id = createGroup({
      name: groupName,
      plannedCenter: planned?.code,
      members: members.map(c => ({
        name: c.name,
        appId: c.appId,
        amount: c.amount ?? 0,
        role: c.appId === leader ? 'Leader' : c.appId === secretary ? 'Secretary' : 'Member',
      })),
    });
    toast.show(`Group created · ${groupName}`);
    celebrate(() => navigation.replace(MFI_ROUTES.GROUP, { group: id }));
  };

  const footer = celebrating ? undefined : (
    <View>
      {part === 1 ? <SelectedStrip names={members.map(m => m.name)} onRemove={i => toggle(members[i].appId)} /> : null}
      {part === 0 ? (
        <ActionBar
          next={`Members · pick ${MIN_GROUP_SIZE} to ${MAX_GROUP_SIZE} people`}
          hint={name.trim() ? undefined : err}
          actions={[{ label: 'Next: Members', disabled: !!err, onPress: () => setPart(1) }]}
        />
      ) : part === 1 ? (
        <ActionBar
          next="Roles · Leader and Secretary"
          hint={
            customers.length === 0
              ? 'No customers are ready · finish onboarding first'
              : members.length < MIN_GROUP_SIZE
                ? `Pick ${MIN_GROUP_SIZE - members.length} more to reach ${MIN_GROUP_SIZE}`
                : undefined
          }
          actions={[
            { label: 'Back', onPress: () => setPart(0) },
            { label: 'Next: Roles', disabled: members.length < MIN_GROUP_SIZE, onPress: () => setPart(2) },
          ]}
        />
      ) : (
        <ActionBar
          next={`${name.trim()} · then verify, pledge, training and the group test`}
          hint={missingRole ? `Choose ${missingRole} to continue` : undefined}
          actions={[
            { label: 'Back', onPress: () => setPart(1) },
            { label: 'Create group', icon: 'users', disabled: !!missingRole, onPress: create },
          ]}
        />
      )}
    </View>
  );

  return (
    <ScreenLayout
      key={part} // remount so each part starts at the top
      title="Create a group"
      subtitle={stepLine('New group')}
      stage={stageProps(STEP.group)}
      closeIcon
      onBack={stepBack}
      footer={footer}>
      {celebrating ? (
        <View style={s.done}>
          <SuccessBurst />
          <AppText variant="h">Group created</AppText>
          <AppText variant="sm" tone="muted">{name.trim()}</AppText>
        </View>
      ) : (
        <>
          <Card>
            <PartStepper parts={PARTS} current={part} onPress={setPart} />
          </Card>
          {part === 0 ? (
            <>
              <NextStepCard
                title="Give the group a name"
                description="Groups are numbered in order, so the suggested names are free."
              />
              <Card padded={false}>
                <ListRow
                  icon="mapPin"
                  title={planned ? `Planned center: ${planned.name}` : 'No center yet'}
                  subtitle={`${planned ? `${planned.code} · ` : ''}it will join a center only after the Branch Manager approves it`}
                />
              </Card>
              <AppTextInput
                title="Group name"
                required
                placeholder={`e.g. ${suggestions[0]}`}
                value={name}
                onChangeText={setName}
                isError={!!name.trim() && !!err}
                errorMessage={err}
                helperText="Members in a group should live close together and trust each other."
              />
              <View style={s.names}>
                <Eyebrow>Suggested names</Eyebrow>
                <ChipGroup options={suggestions.map(n => ({ label: n, value: n }))} value={name} onChange={setName} />
              </View>
            </>
          ) : part === 1 ? (
            <MembersPart
              customers={customers}
              picked={picked}
              onToggle={toggle}
              onSetMany={setMany}
              onOpenCustomers={() => goToTab(navigation, TABS.CUSTOMERS)}
            />
          ) : (
            <RolesPart
              groupName={name.trim()}
              centerLine={planned ? `Not in a center yet · planned ${planned.name}` : 'Not in a center yet'}
              members={members}
              leader={leader}
              secretary={secretary}
              onLeader={chooseLeader}
              onSecretary={chooseSecretary}
            />
          )}
        </>
      )}
    </ScreenLayout>
  );
};

export default CreateGroupScreen;
