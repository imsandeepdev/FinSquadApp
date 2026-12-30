import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Avatar, StatusChip } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { formatINR } from '../../../../common/utils/format';
import { getVerification, useVerifications } from '../groupStore';
import { VerifyChip } from '../MemberVerification';
import { isVerified } from '../verification';
import { blockReason, distanceLabel, isBlocked, isTooFar, isWrongFrequency } from '../AddMembers/const';
import { Candidate } from '../AddMembers/types';
import { getStyles } from './styles';

interface Props {
  candidate: Candidate;
  /** Ticked. */
  on: boolean;
  onPress: () => void;
  divider?: boolean;
  /** Initials circle after the checkbox (the Create group list). */
  avatar?: boolean;
  /** Opens the customer's five checks (shown as a "Complete" link while some are missing). */
  onVerify?: () => void;
}

/**
 * One big tap row of a "who can join this group" list: the whole row is the checkbox.
 * Blocked rows are grey and say why in a chip and in one plain sentence.
 */
const CandidateRow: React.FC<Props> = ({ candidate: c, on, onPress, divider, avatar, onVerify }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const blocked = isBlocked(c);
  const reason = blockReason(c);
  useVerifications();
  const incomplete = !blocked && !isVerified(getVerification(c.appId));
  return (
    <Pressable
      disabled={blocked}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled: blocked }}
      style={[s.row, blocked && s.rowBlocked, divider && s.divider]}>
      <View style={[s.box, blocked ? s.boxBlocked : on ? s.boxOn : s.boxOff]}>
        {on ? <AppIcon name="check" size={16} color={themeColor.white} strokeWidth={3} /> : null}
      </View>
      {avatar ? <Avatar name={c.name} size={40} /> : null}
      <View style={s.text}>
        <AppText variant="sm" bold tone={blocked ? 'muted' : 'default'}>{c.name}</AppText>
        <AppText variant="xs" tone="muted" num>
          {c.amount ? `${c.appId} · ${formatINR(c.amount)}` : c.appId}
        </AppText>
        <View style={s.chips}>
          {c.inGroup ? <StatusChip label={`In ${c.inGroup}`} tone="danger" icon="users" size="sm" keepCase /> : null}
          {c.distanceM !== undefined ? (
            <StatusChip label={distanceLabel(c.distanceM)} tone={isTooFar(c) ? 'danger' : 'success'} icon="mapPin" size="sm" keepCase />
          ) : null}
          {c.frequency ? (
            <StatusChip
              label={c.frequency}
              tone={isWrongFrequency(c) ? 'danger' : 'success'}
              icon={isWrongFrequency(c) ? 'xOct' : 'shieldCheck'}
              size="sm"
            />
          ) : null}
          {c.sameHouseholdAs ? (
            <StatusChip label="Same household" tone="danger" icon="home2" size="sm" />
          ) : (
            <StatusChip label="Own household" tone="success" icon="home2" size="sm" />
          )}
        </View>
        {blocked ? null : (
          <View style={s.chips}>
            <VerifyChip memberKey={c.appId} missing />
            {incomplete && onVerify ? (
              <Pressable onPress={onVerify} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Complete checks for ${c.name}`}>
                <AppText variant="xs" bold style={s.link}>Complete</AppText>
              </Pressable>
            ) : null}
          </View>
        )}
        {reason ? (
          <View style={s.reason}>
            <AppIcon name="info" size={14} color={themeColor.tone.danger.fg} />
            <AppText variant="xs" tone="danger" style={s.reasonText}>{reason}</AppText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};

export default CandidateRow;
