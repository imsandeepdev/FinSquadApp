import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, Avatar, Card, KeyValueList, NextStepCard, SectionCard, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatINR } from '../../../../../utils/format';
import { Candidate } from '../../AddMembers/types';
import IconLine from '../../IconLine';
import MemberRow from '../../MemberRow';
import { ROLE_HELP, formationChecks } from '../const';
import { getStyles } from './styles';

type RoleName = keyof typeof ROLE_HELP;

interface Props {
  groupName: string;
  /** Where the group is: "Not in a center yet" until it is approved and assigned. */
  centerLine: string;
  members: Candidate[];
  leader?: string;
  secretary?: string;
  onLeader: (id: string) => void;
  onSecretary: (id: string) => void;
}

/**
 * Part 3 of Create group: one radio list per role, then the review of the whole group. Nobody holds both roles:
 * tapping the other role's holder moves them over (the index screen clears the role they leave).
 */
const RolesPart: React.FC<Props> = ({ groupName, centerLine, members, leader, secretary, onLeader, onSecretary }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const chosen = Number(!!leader) + Number(!!secretary);
  const roleOf = (id: string) => (id === leader ? 'Leader' : id === secretary ? 'Secretary' : 'Member');
  const total = members.reduce((sum, m) => sum + (m.amount ?? 0), 0);

  const list = (role: RoleName, value: string | undefined, other: string | undefined, onChange: (id: string) => void) => (
    <Card padded={false}>
      <AppText variant="caps" tone="muted" style={s.head}>{role}</AppText>
      <AppText variant="xs" tone="muted" style={s.help}>{ROLE_HELP[role]}</AppText>
      {members.map(m => {
        const on = m.appId === value;
        const taken = m.appId === other;
        return (
          <Pressable
            key={m.appId}
            onPress={() => onChange(m.appId)}
            accessibilityRole="radio"
            accessibilityLabel={`${role}: ${m.name}`}
            accessibilityState={{ checked: on }}
            style={[s.row, s.divider, taken && s.taken]}>
            <View style={[s.radio, on ? s.radioOn : s.radioOff]}>{on ? <View style={s.dot} /> : null}</View>
            <Avatar name={m.name} size={36} />
            <View style={s.text}>
              <AppText variant="sm" bold tone={taken ? 'muted' : 'default'} numberOfLines={1}>{m.name}</AppText>
              <AppText variant="xs" tone="muted" num>{formatINR(m.amount ?? 0)}</AppText>
            </View>
            {taken ? <StatusChip label={`Is ${role === 'Leader' ? 'Secretary' : 'Leader'}`} size="sm" /> : null}
          </Pressable>
        );
      })}
    </Card>
  );

  return (
    <>
      <NextStepCard
        state={chosen === 2 ? 'done' : 'now'}
        title={chosen === 2 ? 'Check the group, then create it' : 'Choose a Leader and a Secretary'}
        description={chosen === 2 ? 'Everyone else is a plain Member.' : 'One person for each role. Everyone else is a plain Member.'}
        progress={{ done: chosen, total: 2, label: `${chosen} of 2 roles chosen` }}
      />
      {list('Leader', leader, secretary, onLeader)}
      {list('Secretary', secretary, leader, onSecretary)}

      <SectionCard title="Review" icon="clipboard" titleStyle="bold">
        <KeyValueList
          divided
          items={[
            { label: 'Group name', value: groupName, bold: true },
            { label: 'Center', value: centerLine },
            { label: 'Members', value: String(members.length) },
            { label: 'Total applied', value: formatINR(total), bold: true },
          ]}
        />
      </SectionCard>
      <Card padded={false}>
        {members.map((m, i) => (
          <MemberRow
            key={m.appId}
            name={m.name}
            divider={i > 0}
            subtitle={`${roleOf(m.appId)} · ${formatINR(m.amount ?? 0)}`}
            right={roleOf(m.appId) === 'Member' ? undefined : <StatusChip label={roleOf(m.appId)} tone="info" size="sm" />}
          />
        ))}
      </Card>
      <SectionCard title="Formation checks" icon="shieldCheck" titleStyle="bold">
        <View style={s.checks}>
          {formationChecks(members).map(c => (
            <IconLine key={c.label} label={c.label} icon={c.ok ? 'check' : 'alert'} tone={c.ok ? 'success' : 'warning'} />
          ))}
        </View>
      </SectionCard>
    </>
  );
};

export default RolesPart;
