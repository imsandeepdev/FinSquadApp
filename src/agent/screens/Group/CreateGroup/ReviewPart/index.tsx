import React from 'react';
import { View } from 'react-native';
import { Card, KeyValueList, NextStepCard, SectionCard } from '../../../../../common/components';
import { formatINR } from '../../../../../common/utils/format';
import { Candidate } from '../../AddMembers/types';
import IconLine from '../../IconLine';
import MemberRow from '../../MemberRow';
import { formationChecks } from '../const';
import { styles as s } from './styles';

interface Props {
  groupName: string;
  /** Where the group is: "Not in a center yet" until it is approved and assigned. */
  centerLine: string;
  members: Candidate[];
}

/** Part 3 of Create group: the review of the whole group before it is created. */
const ReviewPart: React.FC<Props> = ({ groupName, centerLine, members }) => {
  const total = members.reduce((sum, m) => sum + (m.amount ?? 0), 0);

  return (
    <>
      <NextStepCard state="done" title="Check the group, then create it" description="Verification, the pledge, training and the group test come after this." />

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
            subtitle={formatINR(m.amount ?? 0)}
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

export default ReviewPart;
