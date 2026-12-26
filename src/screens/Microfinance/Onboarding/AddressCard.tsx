import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppText, SectionCard } from '../../../components';
import { MFI_ROUTES } from '../../../utils/const';
import { CustomerFile } from '../../../reduxSaga/TypeRequest/onboarding';

/**
 * The saved address with "Change address" (25 Dec 2026): it can be corrected after saving, until the GRT is requested or the loan
 * goes to credit. `customer.addressLock` is null while it can change; else it is the server's reason, shown in place of the button.
 * Nothing is drawn before the address step is saved.
 */
const AddressCard: React.FC<{ file: CustomerFile }> = ({ file }) => {
  const navigation = useNavigation<any>();
  const a = file.address;
  if (!a?.house) return null;
  const lock = file.customer.addressLock;
  return (
    <SectionCard
      title="Address"
      icon="home2"
      meta={lock ? undefined : <AppButton variant="tonal" size="sm" title="Change address" onPress={() => navigation.navigate(MFI_ROUTES.ADDRESS, { change: true })} />}>
      <AppText variant="sm">{[a.house, a.village, a.postOffice, a.district, a.state, a.pin].filter(Boolean).join(', ')}</AppText>
      {lock ? <AppText variant="xs" tone="muted">{lock}</AppText> : null}
    </SectionCard>
  );
};

export default AddressCard;
