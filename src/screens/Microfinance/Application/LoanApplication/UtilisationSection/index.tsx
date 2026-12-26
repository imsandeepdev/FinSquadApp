import React from 'react';
import { View } from 'react-native';
import { AppTextInput, InfoNote, SectionCard } from '../../../../../components';
import { formatINR, formatNumber } from '../../../../../utils/format';
import { FieldRules } from '../../../../../reduxSaga/Helper/common/fieldHelper';
import { UtilisationValues } from '../types';
import { styles } from './styles';

interface Props {
  values: UtilisationValues;
  onChange: (patch: Partial<UtilisationValues>) => void;
  /** The scheme's levels: each field is required, optional or hidden. */
  rules: FieldRules;
  loanAmount: number;
  /** Message under a field: utilisation.quotationAmount, ... */
  errorOf: (field: string) => string | undefined;
}

const digits = (t: string) => t.replace(/\D/g, '').slice(0, 7);
const grouped = (d: string) => (d ? formatNumber(Number(d)) : '');

/** What the money buys. Quotation less own contribution should cover the loan; the server only warns when it does not. */
const UtilisationSection: React.FC<Props> = ({ values, onChange, rules, loanAmount, errorOf }) => {
  const shown = (key: keyof UtilisationValues) => rules.shown(`utilisation.${key}`);
  const props = (key: keyof UtilisationValues) => {
    const message = errorOf(`utilisation.${key}`);
    return { ...rules.label(`utilisation.${key}`), isError: !!message, errorMessage: message };
  };
  const money = (title: string, key: 'quotationAmount' | 'ownContribution' | 'expectedExtraIncome') => (
    <AppTextInput
      title={title}
      prefix="₹"
      keyboardType="number-pad"
      value={grouped(values[key])}
      onChangeText={t => onChange({ [key]: digits(t) })}
      {...props(key)}
    />
  );
  const quotation = shown('quotationAmount') ? Number(values.quotationAmount) : 0;
  const own = shown('ownContribution') ? Number(values.ownContribution) : 0;
  const shortBy = loanAmount - (quotation - own);
  const sum = own ? `${formatINR(quotation)} − ${formatINR(own)}` : formatINR(quotation);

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
      {shown('quotationAmount') ? money('Quotation', 'quotationAmount') : null}
      {shown('ownContribution') ? money('Own contribution', 'ownContribution') : null}
      {quotation > 0 ? (
        <View style={styles.note}>
          {shortBy <= 0 ? (
            <InfoNote icon="checkCircle" tone="success">{`${sum} covers the ${formatINR(loanAmount)} loan`}</InfoNote>
          ) : (
            <InfoNote icon="alert" tone="warning">{`${sum} is ${formatINR(shortBy)} short of the ${formatINR(loanAmount)} loan`}</InfoNote>
          )}
        </View>
      ) : null}
      {shown('supplierName') ? (
        <AppTextInput title="Supplier" value={values.supplierName} onChangeText={supplierName => onChange({ supplierName })} {...props('supplierName')} />
      ) : null}
      {shown('expectedExtraIncome') ? money('Expected extra income / month', 'expectedExtraIncome') : null}
    </SectionCard>
  );
};

export default UtilisationSection;
