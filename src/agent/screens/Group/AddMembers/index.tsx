import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppIcon, AppText, BottomSheet, Card, ChipGroup, SearchBar } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MAX_GROUP_SIZE } from '../const';
import CandidateRow from '../CandidateRow';
import { getVerification, useVerifications } from '../groupStore';
import MemberVerification from '../MemberVerification';
import { isVerified } from '../verification';
import { CANDIDATES, DEFAULT_SELECTED, isBlocked } from './const';
import { Candidate } from './types';
import { getStyles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called with how many were added and who. */
  onAdd?: (n: number, added: Candidate[]) => void;
  groupName?: string;
  /** Members the group already has. */
  memberCount?: number;
  /** APP- ids already in the group: they are not offered again. */
  exclude?: string[];
}

/** Add-members sheet: only candidates within 1 km, one per household, same frequency can be ticked. */
const AddMembers: React.FC<Props> = ({ visible, onClose, onAdd, groupName = 'Durga JLG-3', memberCount = 3, exclude = [] }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [ticked, setTicked] = useState<string[]>(DEFAULT_SELECTED);
  const [added, setAdded] = useState<string[]>([]);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [verifying, setVerifying] = useState<Candidate>();
  useVerifications();

  const q = query.trim().toLowerCase();
  const rows = CANDIDATES.filter(
    c =>
      !added.includes(c.appId) &&
      !exclude.includes(c.appId) &&
      (!q || c.name.toLowerCase().includes(q) || c.appId.toLowerCase().includes(q)) &&
      (!onlyVerified || isVerified(getVerification(c.appId))),
  );
  const room = MAX_GROUP_SIZE - memberCount;
  const selected = ticked.filter(id => !exclude.includes(id));

  const full = () => toast.show(`A group can have at most ${MAX_GROUP_SIZE} members`, { tone: 'info' });

  const toggle = (c: Candidate) => {
    if (isBlocked(c)) return;
    if (!selected.includes(c.appId) && selected.length >= room) return full();
    setTicked(cur => (cur.includes(c.appId) ? cur.filter(id => id !== c.appId) : [...cur, c.appId]));
  };

  const eligible = rows.filter(c => !isBlocked(c)).map(c => c.appId);
  // Full also reads as "all": the button then clears instead of offering a pick that cannot grow.
  const allOn = eligible.length > 0 && (eligible.every(id => selected.includes(id)) || selected.length >= room);
  const selectAll = () => {
    setTicked(allOn ? [] : eligible.slice(0, room));
    if (!allOn && eligible.length > room) full();
  };

  const submit = () => {
    const picked = CANDIDATES.filter(c => selected.includes(c.appId));
    onAdd?.(picked.length, picked);
    setAdded(cur => [...cur, ...selected]);
    setTicked([]);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Add members"
      meta={`${groupName} · ${memberCount} of ${MAX_GROUP_SIZE}`}
      footer={
        <AppButton
          variant="primary"
          size="lg"
          title={selected.length === 1 ? 'Add 1 member' : `Add ${selected.length} members`}
          disabled={selected.length === 0}
          onPress={submit}
        />
      }>
      <View style={s.counter}>
        <View style={s.text}>
          <AppText variant="sm" bold num>{`${memberCount + selected.length} of ${MAX_GROUP_SIZE} max`}</AppText>
          <AppText variant="xs" tone="muted" num>{`${memberCount} already in · ${selected.length} new`}</AppText>
        </View>
        {eligible.length ? (
          <AppButton variant="secondary" size="sm" icon={allOn ? 'x' : 'userCheck'} title={allOn ? 'Clear all' : 'Select all eligible'} onPress={selectAll} />
        ) : null}
      </View>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Name or APP- id" />
      <ChipGroup
        compact
        options={[{ label: 'All customers', value: 'all' }, { label: 'Verified only', value: 'verified' }]}
        value={onlyVerified ? 'verified' : 'all'}
        onChange={v => setOnlyVerified(v === 'verified')}
      />
      <Card padded={false}>
        {rows.length === 0 ? (
          <AppText variant="sm" tone="muted" style={s.empty}>No matching candidates.</AppText>
        ) : null}
        {rows.map((c, i) => (
          <CandidateRow key={c.appId} candidate={c} on={selected.includes(c.appId)} divider={i > 0} onPress={() => toggle(c)} onVerify={() => setVerifying(c)} />
        ))}
      </Card>
      <View style={s.hint}>
        <AppIcon name="info" size={16} color={themeColor.textMuted} />
        <AppText variant="caption" tone="muted">Grey rows can’t be added · the red line says why</AppText>
      </View>
      <MemberVerification visible={!!verifying} onClose={() => setVerifying(undefined)} memberKey={verifying?.appId ?? ''} name={verifying?.name ?? ''} distanceM={verifying?.distanceM} />
    </BottomSheet>
  );
};

export default AddMembers;
