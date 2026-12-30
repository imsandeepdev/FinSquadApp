import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppText, SectionCard } from '../../../common/components';
import { MFI_ROUTES } from '../../../common/utils/const';
import { readOnlyFile } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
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
  // No button when the address is locked, when the address form is switched off (the Aadhaar address is used), or when the file is another officer's (`canEdit` false).
  const lock = file.customer.addressLock;
  const fixed = !!lock || readOnlyFile(file) || file.fields?.addressForm === 'hidden';
  return (
    <SectionCard
      title="Address"
      icon="home2"
      meta={fixed ? undefined : <AppButton variant="tonal" size="sm" title="Change address" onPress={() => navigation.navigate(MFI_ROUTES.ADDRESS, { change: true })} />}>
      <AppText variant="sm">{[a.house, a.village, a.postOffice, a.district, a.state, a.pin].filter(Boolean).join(', ')}</AppText>
      {lock ? <AppText variant="xs" tone="muted">{lock}</AppText> : null}
    </SectionCard>
  );
};

export default AddressCard;
