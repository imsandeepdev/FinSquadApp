import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppButton, BottomSheet, Card, ListRow, StatusChip } from '../../../../../common/components';
import { GroupMember, MemberCheck } from '../../../../../reduxSaga/TypeRequest/group/groupTypes';

const STATUS: Record<MemberCheck['status'], { label: string; tone: 'success' | 'warning' | 'neutral'; icon: 'check' | 'alert' | 'clock' }> = {
  passed: { label: 'Done', tone: 'success', icon: 'check' },
  warning: { label: 'Check', tone: 'warning', icon: 'alert' },
  pending: { label: 'Pending', tone: 'neutral', icon: 'clock' },
};

interface Props {
  member: GroupMember | null;
  onClose: () => void;
  /** Opens the screen of her file that completes a check. */
  onFix: (customerId: number, screen: string) => void;
}

/** One member's own checks (29 `members[].verify`): Aadhaar, live photo, distance, Voter ID, credit. */
const VerifySheet: React.FC<Props> = ({ member, onClose, onFix }) => (
  <BottomSheet visible={!!member} onClose={onClose} title={`Checks · ${member?.name ?? ''}`} footer={<AppButton variant="secondary" title="Close" onPress={onClose} />}>
    <Card padded={false}>
      {(member?.verify ?? []).map((c, i) => {
        const chip = STATUS[c.status] ?? STATUS.pending;
        return (
          <ListRow
            key={c.key}
            divider={i > 0}
            title={c.label}
            subtitle={c.detail ?? undefined}
            right={
              <View style={styles.right}>
                <StatusChip size="sm" label={chip.label} tone={chip.tone} icon={chip.icon} />
                {c.screen ? <AppButton size="sm" variant="tonal" title="Open" onPress={() => onFix(member!.customerId, c.screen!)} /> : null}
              </View>
            }
          />
        );
      })}
    </Card>
  </BottomSheet>
);

const styles = StyleSheet.create({ right: { alignItems: 'flex-end', gap: 6 } });

export default VerifySheet;
