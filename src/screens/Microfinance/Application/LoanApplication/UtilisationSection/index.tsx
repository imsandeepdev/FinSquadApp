import React from 'react';
import { View } from 'react-native';
import { AppTextInput, FieldRow, InfoNote, SectionCard } from '../../../../../components';
import { formatINR, formatNumber } from '../../../../../utils/format';
import { Utilisation } from '../types';
import { styles } from './styles';

interface Props {
  values: Utilisation;
  onChange: (patch: Partial<Utilisation>) => void;
  loanAmount: number;
  emi: number;
  cycle: string;
}

const digits = (t: string) => t.replace(/\D/g, '').slice(0, 7);
const grouped = (d: string) => (d ? formatNumber(Number(d)) : '');

/** What the money buys: asset, quotation vs own contribution (must cover the loan), supplier, extra income. */
const UtilisationSection: React.FC<Props> = ({ values, onChange, loanAmount, emi, cycle }) => {
  const quotation = Number(values.quotation);
  const own = Number(values.own);
  const shortBy = loanAmount - (quotation - own);
  const sum = `${formatINR(quotation)} − ${formatINR(own)}`;
  const extra = Number(values.extraIncome);

  return (
    <SectionCard title="Loan utilisation" icon="target" bodyStyle={styles.body}>
      <AppTextInput title="Asset / activity" required value={values.asset} onChangeText={asset => onChange({ asset })} />
      <FieldRow>
        <AppTextInput
          title="Quotation"
          required
          prefix="₹"
          keyboardType="number-pad"
          value={grouped(values.quotation)}
          onChangeText={t => onChange({ quotation: digits(t) })}
        />
        <AppTextInput
          title="Own contribution"
          required
          prefix="₹"
          keyboardType="number-pad"
          value={grouped(values.own)}
          onChangeText={t => onChange({ own: digits(t) })}
        />
      </FieldRow>
      {quotation > 0 ? (
        <View style={styles.note}>
          {shortBy <= 0 ? (
            <InfoNote icon="checkCircle" tone="success">{`${sum} covers the ${formatINR(loanAmount)} loan`}</InfoNote>
          ) : (
            <InfoNote icon="alert" tone="warning">{`${sum} is ${formatINR(shortBy)} short of the ${formatINR(loanAmount)} loan`}</InfoNote>
          )}
        </View>
      ) : null}
      <FieldRow>
        <AppTextInput title="Supplier" optional value={values.supplier} onChangeText={supplier => onChange({ supplier })} />
        <AppTextInput title="Loan cycle" locked value={cycle} />
      </FieldRow>
      <AppTextInput
        title="Expected extra income / month"
        required
        prefix="₹"
        keyboardType="number-pad"
        value={grouped(values.extraIncome)}
        onChangeText={t => onChange({ extraIncome: digits(t) })}
        helperText={extra > 0 ? `${(extra / emi).toFixed(1)} × the EMI` : undefined}
      />
    </SectionCard>
  );
};

export default UtilisationSection;
