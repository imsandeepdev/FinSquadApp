import React, { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { AppButton } from '../../../common/components';
import { canCallNow, hourText } from '../../../reduxSaga/Helper/collect/collectHelper';
import { ContactHours } from '../../../reduxSaga/TypeRequest/collect';
import { useToast } from '../../../common/utils/provider/toastProvider';

const MINUTE_MS = 60000;

/**
 * Opens the phone's dialer, only within the call hours the server gave (`hours` of 59 / 60 / 74, or lookups `limits.contact`), turned on and off by the phone's clock:
 * a list can stay open for hours. `onCalled` runs after the dialer opened (the follow-up sheet, 73).
 */
const CallButton: React.FC<{ phone: string; hours?: Pick<ContactHours, 'from' | 'to'> | null; onCalled?: () => void }> = ({ phone, hours, onCalled }) => {
  const toast = useToast();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), MINUTE_MS);
    return () => clearInterval(t);
  }, []);
  const open = canCallNow(now, hours);
  const call = () => {
    if (!canCallNow(new Date(), hours)) {
      toast.show(hours ? `Calls are allowed from ${hourText(hours.from)} to ${hourText(hours.to)}` : 'Calls are not allowed now', { tone: 'warning', icon: 'phone' });
      return;
    }
    Linking.openURL(`tel:${phone}`).then(onCalled, () => toast.show('This phone cannot make calls', { tone: 'danger' }));
  };
  return <AppButton size="sm" variant="secondary" icon="phone" title="Call" disabled={!open} onPress={call} />;
};

export default CallButton;
