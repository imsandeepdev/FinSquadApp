import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, Avatar, AvatarStack, Card, ListRow, NextStepCard, ScreenLayout, SectionCard, StatusChip,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { CENTERS } from '../../mock';
import AddMembers from '../../Group/AddMembers';
import { readyCustomers } from '../../Group/CreateGroup/const';
import { setupLine } from '../../Group/GroupSetupSteps/const';
import { addMembersTo, createdFacts, useCreatedGroups } from '../../Group/groupStore';
import { MAX_GROUP_SIZE } from '../../Group/const';
import MapPreview from '../MapPreview';
import { CENTER_GROUPS, RAMPUR, centerStats } from '../const';
import { getStyles } from './styles';

/** One entry per member so the AvatarStack's "+N" is right (demo data only). */
const memberNames = (c: { members: number }) => Array.from({ length: c.members }, (_, i) => `Member ${i + 1}`);

/**
 * Demo center detail (route param `code`, the demo centers): the real one is ApiCenterDetail (param `centerId`).
 * S81 center detail. Route param `code` picks the header from the centers list (defaults to Rampur Center 04);
 * the meeting and people below are the Rampur demo story. The Groups card lists only groups that are ACTIVE in this center;
 * groups still waiting for the Branch Manager's approval sit in a dashed card under it with their setup step.
 */
const DemoCenterDetail = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const center = CENTERS.find(c => c.code === route.params?.code) ?? CENTERS[0];
  const { leader, nextMeeting } = RAMPUR;
  const live = center.status !== 'Pending sync';
  const all = useCreatedGroups();
  const [addingTo, setAddingTo] = useState<string>();
  const rampur = center.code === RAMPUR.code;
  const stats = centerStats(center, all);
  const activeMade = all.filter(g => g.centerCode === center.code);
  const waitingMade = all.filter(g => !g.centerCode && g.plannedCenter === center.code);
  const waitingDemo = rampur ? CENTER_GROUPS.filter(g => !g.active) : [];
  const adding = all.find(g => g.id === addingTo);
  const createGroup = () => navigation.navigate(MFI_ROUTES.CREATE_GROUP, { centerCode: center.code });

  return (
    <ScreenLayout
      title={center.name}
      subtitle={`${center.code} · ${center.village} · ${center.status}`}
      headerRight={[{ icon: 'pen', onPress: () => navigation.navigate(MFI_ROUTES.CENTER_FORM) }]}
      footer={
        rampur ? (
          <ActionBar
            next={`Group formation · ${RAMPUR.focusGroup}`}
            actions={[{ label: `Open ${RAMPUR.focusGroup}`, onPress: () => navigation.navigate(MFI_ROUTES.GROUP, { group: 'laxmi' }) }]}
          />
        ) : (
          <ActionBar next="A new group joins this center after approval" actions={[{ label: 'Create a group', icon: 'plus', disabled: !live, onPress: createGroup }]} />
        )
      }>
      {live ? (
        <NextStepCard
          title="Your center is ready · next: open your group"
          description={`Meeting on ${nextMeeting.to}. A group joins this center only after the Branch Manager approves it; open one below to finish its setup.`}
        />
      ) : (
        <NextStepCard
          state="waiting"
          who="Sync"
          title="This center is saved on your phone"
          description="It goes live when you sync. You can open its groups after that."
        />
      )}
      <MapPreview
        height={104}
        right={
          <AppButton
            variant="secondary"
            size="sm"
            icon="navigation"
            title="Navigate"
            onPress={() => toast.show('Navigation opens the maps app', { tone: 'info' })}
          />
        }
      />

      <Card>
        <View style={s.meetingHead}>
          <View style={s.tile}>
            <AppIcon name="calendar" size={20} color={themeColor.primaryLightText} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="sm" bold>{RAMPUR.meetingLine}</AppText>
            <AppText variant="xs" tone="muted">{RAMPUR.place}</AppText>
          </View>
        </View>
        <View style={s.next}>
          <AppText variant="caps" tone="muted">Next meeting</AppText>
          <StatusChip label={`${nextMeeting.from} → ${nextMeeting.to}`} tone="warning" icon="calendar" keepCase />
        </View>
        <AppText variant="caption" tone="muted" style={s.note}>
          {`${nextMeeting.from} is a branch holiday · moved to the next working day`}
        </AppText>
        <Pressable style={s.declaration} onPress={() => navigation.navigate(MFI_ROUTES.CENTRE_DECLARATION)} accessibilityRole="button">
          <AppIcon name="clipboard" size={18} color={themeColor.primaryLightText} />
          <AppText variant="sm" bold style={{ flex: 1 }}>Centre declaration</AppText>
          <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
        </Pressable>
      </Card>

      <Card padded={false}>
        <ListRow
          leading={<Avatar name={leader.name} size={36} />}
          title={leader.name}
          subtitle={`Center leader · ${maskMobile(leader.mobile)}`}
          right={
            <Pressable
              style={s.call}
              accessibilityLabel={`Call ${leader.name}`}
              onPress={() => toast.show(`Calling ${leader.name} (demo)`, { tone: 'info', icon: 'phone' })}>
              <AppIcon name="phone" size={18} />
            </Pressable>
          }
        />
        <ListRow
          divider
          leading={<Avatar name={RAMPUR.officer} size={36} />}
          title={RAMPUR.officer}
          subtitle={`Assigned officer · ${stats.members} members · ${RAMPUR.distanceKm} km`}
        />
      </Card>

      <SectionCard
        title={`Groups · ${stats.active} active · ${stats.waiting} waiting`}
        icon="users"
        titleStyle="bold"
        flush
        meta={stats.members ? <AvatarStack names={memberNames({ ...center, members: stats.members })} /> : undefined}
        footer={
          <AppText variant="caption" tone="muted">
            {`Target ${stats.target} groups${stats.active > stats.target ? ' · over target' : ''}`}
          </AppText>
        }>
        {(rampur ? CENTER_GROUPS.filter(g => g.active) : []).map(({ route: to, params, ...g }, i) => (
          <ListRow
            key={g.name}
            divider={i > 0}
            title={g.name}
            subtitle={g.subtitle}
            icon="users"
            right={<StatusChip label={g.chip.label} tone={g.chip.tone} icon={g.chip.icon} size="sm" />}
            onPress={to ? () => navigation.navigate(MFI_ROUTES[to], params) : undefined}
          />
        ))}
        {activeMade.map((g, i) => (
          <ListRow
            key={g.id}
            divider={rampur || i > 0}
            title={g.name}
            subtitle={`${g.members.length} members · approved by ${g.approvedBy?.name ?? 'the Branch Manager'}`}
            icon="users"
            right={<StatusChip label="Active" tone="success" icon="checkCircle" size="sm" />}
            onPress={() => navigation.navigate(MFI_ROUTES.GROUP, { group: g.id })}
          />
        ))}
        {!rampur && activeMade.length === 0 ? (
          <AppText variant="sm" tone="muted" style={s.empty}>The groups of this center are not part of the demo data.</AppText>
        ) : null}
      </SectionCard>

      {waitingDemo.length + waitingMade.length ? (
        <Card variant="dashed" padded={false}>
          <View style={s.waitHead}>
            <AppText variant="caps" tone="muted">Waiting for approval</AppText>
            <AppText variant="xs" tone="muted">Will join after the Branch Manager approves</AppText>
          </View>
          {waitingDemo.map(({ route: to, params, ...g }) => (
            <ListRow
              key={g.name}
              divider
              title={g.name}
              subtitle={g.setup ? setupLine(g.setup) : g.subtitle}
              icon="users"
              right={<StatusChip label="Waiting" tone="neutral" icon="clock" size="sm" dashed />}
              onPress={to ? () => navigation.navigate(MFI_ROUTES[to], params) : undefined}
            />
          ))}
          {waitingMade.map(g => {
            const quick = g.grt !== 'requested' && g.grt !== 'passed' && g.members.length < MAX_GROUP_SIZE;
            return (
              <ListRow
                key={g.id}
                divider
                title={g.name}
                subtitle={setupLine(createdFacts(g))}
                icon="users"
                right={
                  <View style={s.rowRight}>
                    <StatusChip label="Waiting" tone="neutral" icon="clock" size="sm" dashed />
                    {quick ? <AppButton variant="tonal" size="sm" icon="userPlus" title="Add members" onPress={() => setAddingTo(g.id)} /> : null}
                  </View>
                }
                onPress={() => navigation.navigate(MFI_ROUTES.GROUP, { group: g.id })}
              />
            );
          })}
        </Card>
      ) : null}

      {rampur && live ? (
        <View style={s.create}>
          <AppButton variant="secondary" icon="plus" title="Create a group" onPress={createGroup} />
          <AppText variant="xs" tone="muted">The new group joins this center only after the Branch Manager approves it.</AppText>
        </View>
      ) : null}

      <AddMembers
        key={addingTo}
        visible={!!adding}
        onClose={() => setAddingTo(undefined)}
        onAdd={(n, picked) => {
          addMembersTo(adding!.id, picked.map(c => ({ name: c.name, appId: c.appId, amount: c.amount ?? 0, role: 'Member' as const })));
          toast.show(n === 1 ? '1 member added' : `${n} members added`);
        }}
        groupName={adding?.name}
        memberCount={adding?.members.length}
        exclude={readyCustomers(all).filter(c => c.inGroup).map(c => c.appId)}
      />
    </ScreenLayout>
  );
};

export default DemoCenterDetail;
