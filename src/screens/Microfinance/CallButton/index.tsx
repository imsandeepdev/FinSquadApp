import React, { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { AppButton } from '../../../components';
import { canCallNow } from '../../../reduxSaga/Helper/collect/collectHelper';
import { ContactHours } from '../../../reduxSaga/TypeRequest/collect';
import { useToast } from '../../../utils/provider/toastProvider';

const MINUTE_MS = 60000;

/**
 * Opens the phone's dialer, only within the call hours (`hours` of 59 / 60, else 9 AM to 6 PM), turned on and off by the phone's clock:
 * a list can stay open for hours. `onCalled` runs after the dialer opened (the follow-up sheet, 73).
 */
const CallButton: React.FC<{ phone: string; hours?: Pick<ContactHours, 'from' | 'to'>; onCalled?: () => void }> = ({ phone, hours, onCalled }) => {
  const toast = useToast();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), MINUTE_MS);
    return () => clearInterval(t);
  }, []);
  const open = canCallNow(now, hours);
  const call = () => {
    if (!canCallNow(new Date(), hours)) {
      toast.show(`Calls are allowed from ${hours?.from ?? '09:00'} to ${hours?.to ?? '18:00'}`, { tone: 'warning', icon: 'phone' });
      return;
    }
    Linking.openURL(`tel:${phone}`).then(onCalled, () => toast.show('This phone cannot make calls', { tone: 'danger' }));
  };
  return <AppButton size="sm" variant="secondary" icon="phone" title="Call" disabled={!open} onPress={call} />;
};

export default CallButton;
