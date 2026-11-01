import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Callout, Card, InfoNote } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatINR } from '../../../../../utils/format';
import { INCOME_CAP, LOAN_TENURE_MONTHS, MAX_LENDERS, MFI_DEBT_CAP, METER_SCALE, OBLIGATION_CAP } from '../const';
import { Assessment, BureauRow } from '../types';
import CapMeter from '../CapMeter';
import { getStyles } from './styles';

interface Props {
  r: Assessment;
  applied: number;
  bureau: BureauRow[];
  /** "kirana": names the business on the income-over-cap summary. */
  businessLabel: string;
}

interface LedgerLine {
  label: string;
  value: number;
  bold?: boolean;
  deduct?: boolean;
  total?: boolean;
}

const pct = (n: number) => `${n.toFixed(1)}%`;

/** Page 4: the assessment result, in three flavours: eligible (163), income over cap (164), obligation over cap (165). */
const ResultSection: React.FC<Props> = ({ r, applied, bureau, businessLabel }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);

  const ledger = (lines: LedgerLine[]) => (
    <Card padded={false} style={s.ledger}>
      {lines.map((l, i) => (
        <View key={l.label} style={[s.ledgerRow, i > 0 && s.ledgerDivider]}>
          <AppText variant={l.total ? 'h' : 'body'} bold={l.bold} style={s.grow}>{l.label}</AppText>
          <AnimatedNumber
            variant={l.total ? 'h' : 'body'}
            bold
            num
            tone={l.deduct ? 'danger' : 'default'}
            value={l.value}
            format={n => formatINR(l.deduct ? -Math.round(n) : Math.round(n))}
          />
        </View>
      ))}
    </Card>
  );

  const incomeMeter = (
    <CapMeter
      label="Annual income"
      value={formatINR(r.annualIncome)}
      caption="household"
      percent={(r.annualIncome / METER_SCALE) * 100}
      capPercent={(INCOME_CAP / METER_SCALE) * 100}
      capLabel={`cap ${formatINR(INCOME_CAP)}`}
      ok={r.incomeOk}
    />
  );

  const obligationMeter = (
    <CapMeter
      label="Obligation"
      value={pct(r.obligationPct)}
      caption={`${formatINR(r.existingEmi + r.newEmi)} of ${formatINR(r.householdIncome)}`}
      percent={r.obligationPct}
      capPercent={OBLIGATION_CAP}
      capLabel={`cap ${OBLIGATION_CAP}%`}
      ok={r.obligationOk}
    />
  );

  if (!r.incomeOk) {
    return (
      <>
        {ledger([
          { label: `Net business income · ${businessLabel}`, value: r.netBusiness },
          { label: '+ Other household income', value: r.otherIncome },
          { label: '= Household income / month', value: r.householdIncome, bold: true },
        ])}
        <Card>{incomeMeter}</Card>
        <Callout
          tone="danger"
          icon="xOct"
          title="Above the microfinance income limit"
          description={`Household income is ${formatINR(r.annualIncome - INCOME_CAP)} a year over ${formatINR(INCOME_CAP)}. This can’t be a JLG loan.`}
        />
      </>
    );
  }

  if (!r.obligationOk || !r.withinEligible) {
    const bothPeople = bureau.filter(b => b.lenders > 0).length > 1;
    const lenders = r.lenders - 1;
    return (
      <>
        {ledger([
          { label: 'Household income / month', value: r.householdIncome },
          { label: `Existing EMIs · ${lenders} lender${lenders === 1 ? '' : 's'}${bothPeople ? ', both people' : ''}`, value: r.existingEmi },
          { label: `New EMI · ${formatINR(applied)} × ${LOAN_TENURE_MONTHS} mo`, value: r.newEmi },
        ])}
        <Card>{obligationMeter}</Card>
        <Callout
          tone="danger"
          icon="xOct"
          title={r.obligationOk ? 'Instalment is more than the household can afford' : 'Repayments over half the household income'}
          description={
            r.obligationOk
              ? `The most it can afford is ${formatINR(r.maxEmi)} a month.`
              : `All EMIs must stay within ${OBLIGATION_CAP}%. ${LOAN_TENURE_MONTHS} months is already the longest tenure.`
          }
        />
        {r.eligibleLoan > 0 ? (
          <Card variant="selected">
            <View style={s.pick}>
              <View style={s.pickIcon}>
                <AppIcon name="arrowDown" size={22} color={themeColor.white} />
              </View>
              <View style={s.grow}>
                <AnimatedNumber variant="h2" value={r.eligibleLoan} format={n => `Eligible: ${formatINR(Math.round(n))}`} />
                <AppText variant="xs" tone="muted" num>
                  EMI {formatINR(r.eligibleEmi)} · obligation {pct(r.eligibleObligationPct)} · lenders {r.lenders} of {MAX_LENDERS}
                </AppText>
              </View>
              <View style={s.radio}>
                <View style={s.radioDot} />
              </View>
            </View>
          </Card>
        ) : null}
      </>
    );
  }

  return (
    <>
      {ledger([
        { label: 'Net business income', value: r.netBusiness },
        { label: '+ Other household income', value: r.otherIncome },
        { label: '= Household income / month', value: r.householdIncome, bold: true },
        { label: '− Household expenses', value: r.householdExpenses, deduct: true },
        { label: '− Existing EMI', value: r.existingEmi, deduct: true },
        { label: 'Monthly surplus', value: r.surplus, total: true },
      ])}
      <Card style={s.meters}>
        {incomeMeter}
        {obligationMeter}
      </Card>
      <View style={s.tiles}>
        <Card style={s.tile}>
          <AppText variant="caps" tone="muted">Max affordable EMI</AppText>
          <AppText variant="title" num style={s.tileValue}>{formatINR(r.maxEmi)}</AppText>
          <AppText variant="caption" tone="muted">{r.maxEmiBasis === 'surplus' ? '50% of surplus' : `${OBLIGATION_CAP}% obligation cap`}</AppText>
        </Card>
        <Card style={s.tile}>
          <AppText variant="caps" tone="muted">Eligible loan · {LOAN_TENURE_MONTHS} mo</AppText>
          <AnimatedNumber variant="title" num style={s.tileValue} value={r.eligibleLoan} format={n => formatINR(Math.round(n))} />
          <AppText variant="caption" tone="success" bold>Applied {formatINR(applied)} is within the limit</AppText>
        </Card>
      </View>
      <InfoNote icon={r.guardrailsOk ? 'checkCircle' : 'alert'} tone={r.guardrailsOk ? 'success' : 'danger'} center>
        {`Lenders ${r.lenders} of ${MAX_LENDERS} · Microfinance debt ${formatINR(r.mfiDebt)} of ${formatINR(MFI_DEBT_CAP)} · Days past due ${r.maxDpd}`}
      </InfoNote>
    </>
  );
};

export default ResultSection;
