import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppIcon, AppText, Card, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../../common/utils/provider/toastProvider';
import { formatINR } from '../../../../../common/utils/format';
import { PendingRow, Role } from '../const';
import UpdateBank from '../UpdateBank';
import { styles } from './styles';

interface Props {
  row: PendingRow;
  role: Role;
  /** The row's blocker was dealt with on this card (bank fixed, link resent, retry queued). */
  onResolved: (id: string) => void;
}

/** One failed / waiting payout: amount, plain-language reason, and what this role can do about it. */
const PendingCard: React.FC<Props> = ({ row, role, onResolved }) => {
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const [bankOpen, setBankOpen] = useState(false);
  const [bankFixed, setBankFixed] = useState(false);
  const [linkResent, setLinkResent] = useState(false);
  /** Finance: what was queued for this payout ("Retry queued"). */
  const [queued, setQueued] = useState('');

  const finance = role === 'finance';
  const tone = bankFixed ? 'success' : row.tone;
  const reason = bankFixed ? 'Bank verified · operations will retry the payout' : finance ? row.financeReason : row.agentReason;

  const queue = (label: string, message: string) => {
    setQueued(label);
    onResolved(row.id);
    toast.show(message);
  };

  const agentAction = () => {
    if (row.owner === 'officer' && !bankFixed) {
      return <AppButton variant="secondary" size="sm" icon="bank" title="Update bank" onPress={() => setBankOpen(true)} />;
    }
    if (row.owner === 'customer') {
      return (
        <AppButton
          variant="secondary"
          size="sm"
          icon={linkResent ? 'check' : 'send'}
          title={linkResent ? 'Link resent' : 'Resend link'}
          disabled={linkResent}
          onPress={() => {
            setLinkResent(true);
            onResolved(row.id);
            toast.show('Mandate link resent by SMS');
          }}
        />
      );
    }
    return <StatusChip label="Operations will retry / NEFT" tone="info" icon="refresh" size="sm" />;
  };

  const financeAction = () => {
    if (row.owner === 'ops') {
      return queued ? (
        <StatusChip label={queued} tone="info" icon="refresh" size="sm" />
      ) : (
        <>
          <AppButton variant="secondary" size="sm" icon="repeat" title="Switch to NEFT" onPress={() => queue('Queued as NEFT', 'Transfer queued as NEFT')} />
          <AppButton variant="primary" size="sm" icon="refresh" title="Retry transfer" onPress={() => queue('Retry queued · IMPS', 'Transfer queued')} />
        </>
      );
    }
    return (
      <>
        {row.owner === 'officer' ? (
          <StatusChip label="With field officer · update bank" tone="info" icon="user" size="sm" />
        ) : (
          <StatusChip label="With customer" tone="warning" icon="clock" size="sm" />
        )}
        <AppButton variant="secondary" size="sm" title="Retry" disabled />
      </>
    );
  };

  return (
    <Card>
      <View style={styles.head}>
        <View style={styles.who}>
          <AppText variant="sm" bold numberOfLines={1}>{row.name}</AppText>
          <AppText variant="xs" tone="muted" numberOfLines={1}>{`${row.appId} · ${row.group}`}</AppText>
        </View>
        <AppText variant="body" bold num>{formatINR(row.amount)}</AppText>
      </View>

      <View style={[styles.reason, { backgroundColor: themeColor.tone[tone].bg }]}>
        <AppIcon name={tone === 'success' ? 'checkCircle' : tone === 'warning' ? 'clock' : 'alert'} size={16} color={themeColor.tone[tone].fg} />
        <AppText variant="xs" tone={tone} style={styles.reasonText}>{reason}</AppText>
      </View>

      <View style={styles.actions}>{finance ? financeAction() : agentAction()}</View>

      {row.owner === 'officer' && !finance ? (
        <UpdateBank visible={bankOpen} onClose={() => setBankOpen(false)} name={row.name} onVerified={() => {
            setBankFixed(true);
            onResolved(row.id);
            toast.show('Bank verified, operations will retry');
          }} />
      ) : null}
    </Card>
  );
};

export default PendingCard;
