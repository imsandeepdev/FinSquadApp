import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Callout, Card, InfoNote } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { formatINR } from '../../../../../common/utils/format';
import { MAX_LENDERS, MFI_DEBT_CAP } from '../const';
import { IncomeProductLimit } from '../../../../../reduxSaga/TypeRequest/loan';
import { Assessment, BureauRow } from '../types';
import CapMeter from '../CapMeter';
import { getStyles } from './styles';

interface Props {
  r: Assessment;
  bureau: BureauRow[];
  /** "kirana": names the business on the income-over-cap summary. */
  businessLabel: string;
  /** The server's refusal reasons (18 failedRules) when not eligible. */
  failedRules?: string[];
  /** 18 result.products: the eligible amount per scheme. */
  products?: IncomeProductLimit[];
  /** lookups.limits. */
  maxLenders?: number;
  debtCap?: number;
}

interface LedgerLine {
  label: string;
  value: number;
  bold?: boolean;
  deduct?: boolean;
  total?: boolean;
}

const pct = (n: number) => `${n.toFixed(1)}%`;

/**
 * Page 4: the assessment result: eligible, income over cap, obligation over cap, or another refusal (no surplus,
 * below every scheme minimum). No loan amount is applied for yet: the application comes after.
 */
const ResultSection: React.FC<Props> = ({ r, bureau, businessLabel, failedRules, products, maxLenders = MAX_LENDERS, debtCap = MFI_DEBT_CAP }) => {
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
      // The cap marker sits at 75 % of the bar.
      percent={(r.annualIncome / r.incomeCap) * 75}
      capPercent={75}
      capLabel={`cap ${formatINR(r.incomeCap)}`}
      ok={r.incomeOk}
    />
  );

  const obligationMeter = (
    <CapMeter
      label="Obligation"
      value={pct(r.obligationPct)}
      caption={`${formatINR(r.existingEmi)} of ${formatINR(r.householdIncome)}`}
      percent={r.obligationPct}
      capPercent={r.obligationCap}
      capLabel={`cap ${r.obligationCap}%`}
      ok={r.obligationOk}
    />
  );

  const coApplicantRow = r.coApplicantIncome ? [{ label: '+ Co-applicant income', value: r.coApplicantIncome }] : [];

  if (!r.incomeOk) {
    return (
      <>
        {ledger([
          { label: `Net business income · ${businessLabel}`, value: r.netBusiness },
          ...coApplicantRow,
          { label: '+ Other household income', value: r.otherIncome },
          { label: '= Household income / month', value: r.householdIncome, bold: true },
        ])}
        <Card>{incomeMeter}</Card>
        <Callout
          tone="danger"
          icon="xOct"
          title="Above the microfinance income limit"
          description={`Household income is ${formatINR(r.annualIncome - r.incomeCap)} a year over ${formatINR(r.incomeCap)}. This can’t be a JLG loan.`}
        />
      </>
    );
  }

  if (!r.obligationOk || failedRules?.length) {
    const bothPeople = bureau.filter(b => b.lenders > 0).length > 1;
    const lenders = r.lenders - 1;
    return (
      <>
        {ledger([
          { label: 'Household income / month', value: r.householdIncome },
          { label: '− Household expenses', value: r.householdExpenses, deduct: true },
          { label: `− Existing EMIs · ${lenders} lender${lenders === 1 ? '' : 's'}${bothPeople ? ', both people' : ''}`, value: r.existingEmi, deduct: true },
          { label: 'Monthly Income Eligibility', value: r.surplus, total: true },
        ])}
        <Card>{obligationMeter}</Card>
        <Callout
          tone="danger"
          icon="xOct"
          title={r.obligationOk ? 'This household cannot take a group loan' : 'Repayments are too much of the household income'}
          description={
            failedRules?.length
              ? failedRules.join(' · ')
              : `All EMIs must stay within ${r.obligationCap}%.`
          }
        />
        {!failedRules && r.eligibleLoan > 0 ? (
          <Card variant="selected">
            <View style={s.pick}>
              <View style={s.pickIcon}>
                <AppIcon name="arrowDown" size={22} color={themeColor.white} />
              </View>
              <View style={s.grow}>
                <AnimatedNumber variant="h2" value={r.eligibleLoan} format={n => `Eligible: ${formatINR(Math.round(n))}`} />
                <AppText variant="xs" tone="muted" num>
                  EMI {formatINR(r.eligibleEmi)} · obligation {pct(r.eligibleObligationPct)} · lenders {r.lenders} of {maxLenders}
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
        ...coApplicantRow,
          { label: '+ Other household income', value: r.otherIncome },
        { label: '= Household income / month', value: r.householdIncome, bold: true },
        { label: '− Household expenses', value: r.householdExpenses, deduct: true },
        { label: '− Existing EMI', value: r.existingEmi, deduct: true },
        { label: 'Monthly Income Eligibility', value: r.surplus, total: true },
      ])}
      <Card style={s.meters}>
        {incomeMeter}
        {obligationMeter}
      </Card>
      <View style={s.tiles}>
        <Card style={s.tile}>
          <AppText variant="caps" tone="muted">Max affordable EMI</AppText>
          <AppText variant="title" num style={s.tileValue}>{formatINR(r.maxEmi)}</AppText>
          <AppText variant="caption" tone="muted">{r.maxEmiBasis === 'surplus' ? '50% of surplus' : `${r.obligationCap}% obligation cap`}</AppText>
        </Card>
        <Card style={s.tile}>
          <AppText variant="caps" tone="muted">Eligible loan</AppText>
          <AnimatedNumber variant="title" num style={s.tileValue} value={r.eligibleLoan} format={n => formatINR(Math.round(n))} />
          <AppText variant="caption" tone={r.eligibleNote ? 'warning' : 'success'} bold>{r.eligibleNote ?? 'The most she can borrow'}</AppText>
        </Card>
      </View>
      {products?.length ? (
        <Card padded={false} style={s.ledger}>
          {products.map((p, i) => (
            <View key={p.id} style={[s.ledgerRow, i > 0 && s.ledgerDivider]}>
              <AppText variant="body" style={s.grow}>{`${p.name} · up to ${p.tenureMonths} mo`}</AppText>
              <AppText variant="body" bold num tone={p.eligibleAmount > 0 ? 'default' : 'muted'}>
                {p.eligibleAmount > 0 ? formatINR(p.eligibleAmount) : 'Not allowed'}
              </AppText>
            </View>
          ))}
        </Card>
      ) : null}
      <InfoNote icon={r.guardrailsOk ? 'checkCircle' : 'alert'} tone={r.guardrailsOk ? 'success' : 'danger'} center>
        {`Lenders ${r.lenders} of ${maxLenders} · Microfinance debt ${formatINR(r.mfiDebt)} of ${formatINR(debtCap)} · Days past due ${r.maxDpd}`}
      </InfoNote>
    </>
  );
};

export default ResultSection;
