import React from 'react';
import { AppTextInput, SectionCard } from '../../../../../common/components';
import { formatNumber } from '../../../../../common/utils/format';
import { FieldRules } from '../../../../../reduxSaga/Helper/common/fieldHelper';
import { UtilisationValues } from '../types';
import { styles } from './styles';

interface Props {
  values: UtilisationValues;
  onChange: (patch: Partial<UtilisationValues>) => void;
  /** The scheme's levels: each field is required, optional or hidden. */
  rules: FieldRules;
  /** Message under a field: utilisation.ownContribution, ... */
  errorOf: (field: string) => string | undefined;
}

const digits = (t: string) => t.replace(/\D/g, '').slice(0, 7);
const grouped = (d: string) => (d ? formatNumber(Number(d)) : '');

/** What the money buys. */
const UtilisationSection: React.FC<Props> = ({ values, onChange, rules, errorOf }) => {
  const shown = (key: keyof UtilisationValues) => rules.shown(`utilisation.${key}`);
  const props = (key: keyof UtilisationValues) => {
    const message = errorOf(`utilisation.${key}`);
    return { ...rules.label(`utilisation.${key}`), isError: !!message, errorMessage: message };
  };
  const money = (title: string, key: 'ownContribution' | 'expectedExtraIncome') => (
    <AppTextInput
      title={title}
      prefix="₹"
      keyboardType="number-pad"
      value={grouped(values[key])}
      onChangeText={t => onChange({ [key]: digits(t) })}
      {...props(key)}
    />
  );

  return (
    <SectionCard title="Loan utilisation" icon="target" bodyStyle={styles.body}>
      {shown('assetOrActivity') ? (
        <AppTextInput
          title="Details of the purpose"
          placeholder="What she will buy or do"
          value={values.assetOrActivity}
          onChangeText={assetOrActivity => onChange({ assetOrActivity })}
          {...props('assetOrActivity')}
        />
      ) : null}
      {shown('ownContribution') ? money('Own contribution', 'ownContribution') : null}
      {shown('supplierName') ? (
        <AppTextInput title="Supplier" value={values.supplierName} onChangeText={supplierName => onChange({ supplierName })} {...props('supplierName')} />
      ) : null}
      {shown('expectedExtraIncome') ? money('Expected extra income / month', 'expectedExtraIncome') : null}
    </SectionCard>
  );
};

export default UtilisationSection;
