import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppText, Card, ChipGroup, EmptyState, NextStepCard, SearchBar } from '../../../../../common/components';
import { MAX_GROUP_SIZE, MIN_GROUP_SIZE } from '../../const';
import { isBlocked } from '../../AddMembers/const';
import { Candidate } from '../../AddMembers/types';
import CandidateRow from '../../CandidateRow';
import { getVerification, useVerifications } from '../../groupStore';
import MemberVerification from '../../MemberVerification';
import { isVerified } from '../../verification';
import { styles as s } from './styles';

interface Props {
  customers: Candidate[];
  /** APP- ids picked so far. */
  picked: string[];
  onToggle: (id: string) => void;
  /** Tick (or untick) several people at once: "Select all eligible". */
  onSetMany: (ids: string[], on: boolean) => void;
  onOpenCustomers: () => void;
}

/** Part 2 of Create group: a live counter, search, and one big tap row per customer ready to join. */
const MembersPart: React.FC<Props> = ({ customers, picked, onToggle, onSetMany, onOpenCustomers }) => {
  const [query, setQuery] = useState('');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [verifying, setVerifying] = useState<Candidate>();
  useVerifications();
  const q = query.trim().toLowerCase();
  const rows = customers.filter(
    c => (!q || c.name.toLowerCase().includes(q) || c.appId.toLowerCase().includes(q)) && (!onlyVerified || isVerified(getVerification(c.appId))),
  );
  const eligible = rows.filter(c => !isBlocked(c)).map(c => c.appId);
  const allOn = eligible.length > 0 && eligible.every(id => picked.includes(id));
  const n = picked.length;

  return (
    <>
      <NextStepCard
        state={n >= MIN_GROUP_SIZE ? 'done' : 'now'}
        title={n >= MIN_GROUP_SIZE ? `${n} members picked` : 'Pick who is in the group'}
        description={
          n >= MIN_GROUP_SIZE
            ? `Enough to form the group. You can add up to ${MAX_GROUP_SIZE - n} more.`
            : 'They live within 1 km, one per household, and repay on the same schedule. Unverified people can join; finish their checks before the group test.'
        }
        progress={{ done: n, total: MAX_GROUP_SIZE, label: `${n} of ${MIN_GROUP_SIZE} minimum · up to ${MAX_GROUP_SIZE}` }}
      />
      {customers.length === 0 ? (
        <Card>
          <EmptyState
            icon="users"
            title="No customers ready"
            description="Finish onboarding first, then come back to form the group."
            action={{ label: 'Open Customers', icon: 'user', onPress: onOpenCustomers }}
          />
        </Card>
      ) : (
        <>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Name or APP- id" />
          <ChipGroup
            compact
            options={[{ label: 'All customers', value: 'all' }, { label: 'Verified only', value: 'verified' }]}
            value={onlyVerified ? 'verified' : 'all'}
            onChange={v => setOnlyVerified(v === 'verified')}
          />
          <View style={s.allRow}>
            <AppText variant="xs" tone="muted" style={s.allText}>Grey rows can’t join · the red line says why</AppText>
            {eligible.length ? (
              <AppButton
                variant="secondary"
                size="sm"
                icon={allOn ? 'x' : 'userCheck'}
                title={allOn ? 'Clear all' : 'Select all eligible'}
                onPress={() => onSetMany(eligible, !allOn)}
              />
            ) : null}
          </View>
          <Card padded={false}>
            {rows.length === 0 ? <AppText variant="sm" tone="muted" style={s.empty}>No matching customers.</AppText> : null}
            {rows.map((c, i) => (
              <CandidateRow key={c.appId} candidate={c} avatar on={picked.includes(c.appId)} divider={i > 0} onPress={() => onToggle(c.appId)} onVerify={() => setVerifying(c)} />
            ))}
          </Card>
        </>
      )}
      <MemberVerification visible={!!verifying} onClose={() => setVerifying(undefined)} memberKey={verifying?.appId ?? ''} name={verifying?.name ?? ''} distanceM={verifying?.distanceM} />
    </>
  );
};

export default MembersPart;
