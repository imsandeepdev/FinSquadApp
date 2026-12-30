import React from 'react';
import { AppDropdown } from '../../../common/components';
import { useAppSelector } from '../../../reduxSaga/Store';
import FormField from './FormField';

/** '' = "Not decided yet": no `productId` is sent. */
export const schemeId = (value: string) => (value ? Number(value) : undefined);

/**
 * The loan scheme the customer comes for (28 Dec 2026, `productId` of 5 and PATCH). Asked only when the lookups (3) bring `schemes`:
 * an empty list means every scheme has the same onboarding form, and nothing is drawn. The names come from the server.
 */
const SchemeField: React.FC<{ value: string; onChange: (value: string) => void; error?: string; /** A scheme is saved: it can change, but not go back to "Not decided yet" (PATCH has no way to clear it). */ decided?: boolean }> = ({ value, onChange, error, decided }) => {
  const schemes = useAppSelector(s => s.master.lookups?.schemes);
  if (!schemes?.length) return null;
  return (
    <FormField label="Loan scheme" optional pullUp error={error}>
      <AppDropdown
        value={value}
        options={[...(decided ? [] : [{ label: 'Not decided yet', value: '' }]), ...schemes.map(s => ({ label: s.name, value: String(s.id) }))]}
        onSelect={onChange}
        sheetTitle="Loan scheme"
        placeholder="Not decided yet"
      />
    </FormField>
  );
};

export default SchemeField;
