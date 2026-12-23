import React from 'react';
import { Linking } from 'react-native';
import { AppButton } from '../../../components';
import { canCallNow } from '../../../reduxSaga/Helper/collect/collectHelper';
import { useToast } from '../../../utils/provider/toastProvider';

/** Opens the phone's dialer; customers may be called from 9 AM to 6 PM only. */
const CallButton: React.FC<{ phone: string }> = ({ phone }) => {
  const toast = useToast();
  const call = () => {
    if (!canCallNow()) {
      toast.show('Calls are allowed from 9 AM to 6 PM', { tone: 'warning', icon: 'phone' });
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => toast.show('This phone cannot make calls', { tone: 'danger' }));
  };
  return <AppButton size="sm" variant="secondary" icon="phone" title="Call" onPress={call} />;
};

export default CallButton;
