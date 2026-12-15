import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppDropdown, AppIcon, AppText, Callout, Card, ChipGroup, Field, NextStepCard, PartStepper, ScreenLayout,
  SegmentedControl, Toggle,
} from '../../../../components';
import { KeyValueItem } from '../../../../components/KeyValueList';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { stageProps, STEP, TOTAL_STAGES } from '../../const';
import { inStack, missingHint, useDirty } from '../../Onboarding/hooks';
import { DEMO_LOAN, PEOPLE } from '../../mock';
import { OFFER } from '../../Repayment/RepeatLoan/const';
import ScheduleSheet from '../ScheduleSheet';
import CoApplicantCard from './CoApplicantCard';
import NomineeSection from './NomineeSection';
import QuoteBar from './QuoteBar';
import Review from './Review';
import SchemeCard from './SchemeCard';
import UtilisationSection from './UtilisationSection';
import {
  AMOUNT_STEP, FREQUENCIES, FREQUENCY_HINT, INITIAL_UTILISATION, LEADS_TO, OTHER_NOMINEE, PART_CARD, PART_LABELS, PURPOSES, QUOTE_LABEL, SCHEMES,
} from './const';
import { CO_APPLICANT, DEMO_TODAY } from '../const';
import { Frequency, ageOn, amountOptions, buildQuote, insurancePremium, processingFee } from './utils';
import { getStyles } from './styles';

/**
 * S78 as four guided parts (mockups 135-137, 139, 141, 142), one visible at a time:
 *  1 Scheme (scheme, amount, tenure, frequency, purpose) · 2 People (co-applicant, nominee) ·
 *  3 Loan use (utilisation, insurance) · 4 Review (summary, schedule, save).
 * The dark live quote stays pinned on parts 1-3. Weekly / Fortnightly are the same screen with another frequency;
 * "Co-applicant is the nominee" unticked gives 141. Header and Android back step to the previous part first.
 */
const LoanApplicationScreen = () => {
  const navigation = useNavigation<any>();
  // Route param `repeat` (from Repeat loan): a 2nd-cycle loan for a returning member.
  const repeat = !!useRoute<any>().params?.repeat;
  const cycle = repeat ? '2nd cycle' : '1st cycle';
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();

  const [schemeValue, setSchemeValue] = useState(SCHEMES[0].value);
  const [amount, setAmount] = useState(DEMO_LOAN.amount);
  const [tenure, setTenure] = useState(DEMO_LOAN.tenureMonths);
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [sameNominee, setSameNominee] = useState(true);
  const [nominee, setNominee] = useState(OTHER_NOMINEE);
  const [utilisation, setUtilisation] = useState(INITIAL_UTILISATION);
  // Credit-life insurance is shown ticked in the mockups (net ₹29,196 includes it).
  const [insured, setInsured] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [part, setPart] = useState(0);
  const { allowLeave } = useDiscardGuard(
    useDirty({ schemeValue, amount, tenure, frequency, purpose, sameNominee, nominee, utilisation, insured }),
  );

  const scheme = SCHEMES.find(x => x.value === schemeValue) ?? SCHEMES[0];
  // What income assessment allows (cycle 1) or the repeat-loan offer (cycle 2); bigger amounts stay listed but block "Next".
  const eligibleLimit = repeat ? OFFER.limit : DEMO_LOAN.eligibleLoan;
  const aboveLimit = amount > eligibleLimit;
  const limitMessage = `Your eligible limit is ${formatINR(eligibleLimit)}. Lower the amount to continue.`;
  const options = useMemo(() => amountOptions(scheme.min, scheme.max, AMOUNT_STEP, eligibleLimit), [scheme, eligibleLimit]);
  const quote = useMemo(() => buildQuote(amount, tenure, frequency), [amount, tenure, frequency]);
  const premium = insurancePremium(amount);
  const net = amount - processingFee(amount) - (insured ? premium : 0);
  const monthly = frequency === 'monthly';

  const pickScheme = (value: string) => {
    const next = SCHEMES.find(x => x.value === value) ?? SCHEMES[0];
    const snapped = Math.min(next.max, Math.max(next.min, amount));
    setSchemeValue(value);
    setAmount(snapped);
    if (snapped !== amount) toast.show(`Amount set to ${formatINR(snapped)} for ${next.name}`);
    setTenure(t => (next.tenures.includes(t) ? t : next.tenures[next.tenures.length - 1]));
  };

  const nomineeFirstName = (sameNominee ? PEOPLE.ramesh.name : nominee.name).split(' ')[0];
  const nomineeAge = ageOn(nominee.dob, DEMO_TODAY);
  const minor = !sameNominee && nomineeAge !== null && nomineeAge < 18;
  const blockers = [
    aboveLimit ? limitMessage : undefined,
    missingHint(sameNominee ? [] : [['Nominee name', nominee.name], ['Nominee date of birth', nominee.dob], ...(minor ? ([['Guardian name', nominee.guardianName]] as [string, string][]) : [])]),
    missingHint([
      ['Asset / activity', utilisation.asset],
      ['Quotation', utilisation.quotation],
      ['Own contribution', utilisation.own],
      ['Extra income', utilisation.extraIncome],
    ]),
  ];
  const lastPart = PART_LABELS.length - 1;
  const stepBack = part > 0 ? () => setPart(p => p - 1) : undefined;
  useStepBack(stepBack);

  // Back to whoever opened this screen: the sent-back "Fix" loop returns to Application status, otherwise the hub
  // below it (keeping its other params) instead of opening a second one.
  const goHub = (params?: { progress: 'later' }) => {
    allowLeave();
    if (inStack(navigation, MFI_ROUTES.APPLICATION_STATUS)) {
      navigation.popTo(MFI_ROUTES.APPLICATION_STATUS, undefined, { merge: true });
    } else {
      navigation.navigate(MFI_ROUTES.APPLICATION_HUB, params, { pop: true, merge: true });
    }
  };
  const saveDraft = () => {
    toast.show('Draft saved');
    goHub();
  };

  const fromStatus = inStack(navigation, MFI_ROUTES.APPLICATION_STATUS);
  const review = {
    loan: [
      { label: 'Scheme', value: scheme.name },
      { label: 'Amount', value: formatINR(amount), bold: true },
      { label: 'Tenure', value: `${tenure} months` },
      { label: 'Repayment', value: FREQUENCIES.find(f => f.value === frequency)!.label },
      { label: QUOTE_LABEL[frequency], value: `${formatINR(quote.emi)} × ${quote.count - 1} + ${formatINR(quote.last)} last` },
      { label: 'Interest', value: `${formatINR(quote.interest)} · ${DEMO_LOAN.roiPercent}%` },
      { label: 'You receive', value: formatINR(net), bold: true, tone: 'success' },
    ] as KeyValueItem[],
    people: [
      { label: 'Co-applicant', value: `${CO_APPLICANT.name} (${CO_APPLICANT.relation.toLowerCase()})` },
      { label: 'Nominee', value: sameNominee ? `${CO_APPLICANT.name} (co-applicant)` : `${nominee.name} (${nominee.relation.toLowerCase()})` },
      ...(minor ? [{ label: 'Guardian', value: `${nominee.guardianName} (${nominee.guardianRelation.toLowerCase()})` }] : []),
    ] as KeyValueItem[],
    use: [
      { label: 'Purpose', value: purpose },
      { label: 'Asset / activity', value: utilisation.asset },
      { label: 'Quotation', value: formatINR(Number(utilisation.quotation)) },
      { label: 'Own contribution', value: formatINR(Number(utilisation.own)) },
      { label: 'Extra income', value: `${formatINR(Number(utilisation.extraIncome))} a month` },
      { label: 'Insurance', value: insured ? `${formatINR(premium)} · nominee ${nomineeFirstName}` : 'Not taken' },
    ] as KeyValueItem[],
  };

  return (
    <>
      <ScreenLayout
        title="Loan application"
        subtitle={`Step ${STEP.apply} of ${TOTAL_STAGES} · ${repeat ? 'Cycle 2 · repeat loan' : PEOPLE.sunita.name}`}
        stage={stageProps(STEP.apply)}
        onBack={stepBack}
        footer={
          part < lastPart ? (
            <QuoteBar
              label={QUOTE_LABEL[frequency]}
              amount={formatINR(quote.emi)}
              lines={[
                `× ${quote.count - 1} + ${formatINR(quote.last)} last${monthly ? '' : ` · ${quote.count} in all`}`,
                `Interest ${formatINR(quote.interest)} · ${DEMO_LOAN.roiPercent}%`,
                `You receive ${formatINR(net)}`,
              ]}
              onSchedule={() => setScheduleOpen(true)}
              onSaveDraft={saveDraft}
              primaryLabel={`Next: ${PART_LABELS[part + 1]}`}
              onContinue={() => setPart(part + 1)}
              onBack={stepBack}
              blocker={blockers[part]}
              next={LEADS_TO[part]}
            />
          ) : (
            <ActionBar
              next={fromStatus ? 'Back to Application status' : 'Application hub · income assessment'}
              actions={[
                { label: 'Back', onPress: stepBack },
                { label: 'Save draft', onPress: saveDraft },
                { label: 'Save & continue', onPress: () => goHub({ progress: 'later' }) },
              ]}
            />
          )
        }>
        <NextStepCard title={PART_CARD[part].title} description={PART_CARD[part].description} />
        <Card>
          <PartStepper parts={PART_LABELS} current={part} onPress={setPart} />
        </Card>

        {part === 0 ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.rail} contentContainerStyle={s.railContent}>
              {SCHEMES.map(x => (
                <SchemeCard key={x.value} scheme={x} selected={x.value === schemeValue} onPress={() => pickScheme(x.value)} />
              ))}
            </ScrollView>

            <Card>
              <AppText variant="display" num style={s.bigMoney}>{formatINR(amount)}</AppText>
              <AppText variant="xs" tone="muted">
                {`${formatINR(scheme.min)} – ${formatINR(scheme.max)} · ${cycle} · steps of ${formatINR(AMOUNT_STEP)}`}
              </AppText>
              <AppDropdown
                title="Loan amount"
                required
                sheetTitle="Choose loan amount"
                value={String(amount)}
                options={options}
                onSelect={v => setAmount(Number(v))}
                isError={aboveLimit}
                searchable
                initialScrollToSelected
              />
              {aboveLimit ? (
                <View style={s.limitRow}>
                  <AppIcon name="alert" size={14} color={themeColor.tone.danger.fg} />
                  <AppText variant="xs" tone="danger" style={{ flex: 1 }}>{limitMessage}</AppText>
                </View>
              ) : null}
              <Field label="Tenure">
                <ChipGroup
                  options={scheme.tenures.map(m => ({ label: `${m} mo`, value: String(m) }))}
                  value={String(tenure)}
                  onChange={v => setTenure(Number(v))}
                />
              </Field>
            </Card>

            <Field
              label="Repayment frequency"
              style={{ marginTop: 0 }}
              hint={`${FREQUENCY_HINT[frequency]}${monthly ? '' : ` · ${quote.count} instalments`}`}>
              <SegmentedControl options={FREQUENCIES} value={frequency} onChange={v => setFrequency(v as Frequency)} />
            </Field>
            {monthly ? null : (
              <Callout
                tone="neutral"
                icon="calendar"
                description="Instalments fall on the group’s meeting days. When she joins a center, its meeting frequency must match."
              />
            )}

            <View style={s.purpose}>
              <AppDropdown title="Purpose *" sheetTitle="Purpose" value={purpose} options={PURPOSES} onSelect={setPurpose} />
            </View>
          </>
        ) : null}

        {part === 1 ? (
          <>
            <CoApplicantCard onOpenForm={() => navigation.navigate(MFI_ROUTES.ADD_CO_APPLICANT)} />

            <NomineeSection
              sameAsCoApplicant={sameNominee}
              onSameChange={setSameNominee}
              nominee={nominee}
              onChange={patch => setNominee(n => ({ ...n, ...patch }))}
            />
          </>
        ) : null}

        {part === 2 ? (
          <>
            <UtilisationSection
              values={utilisation}
              onChange={patch => setUtilisation(u => ({ ...u, ...patch }))}
              loanAmount={amount}
              emi={quote.emi}
              cycle={cycle}
            />

            <Card>
              <View style={s.insurance}>
                <View style={s.insuranceTile}>
                  <AppIcon name="shield" size={20} color={themeColor.primaryLightText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Toggle
                    variant="switch"
                    label="Credit-life insurance"
                    description={`${formatINR(premium)} · optional · nominee ${nomineeFirstName || 'to be added'}`}
                    value={insured}
                    onValueChange={setInsured}
                  />
                </View>
              </View>
            </Card>
          </>
        ) : null}

        {part === lastPart ? <Review {...review} onSchedule={() => setScheduleOpen(true)} /> : null}
      </ScreenLayout>

      <ScheduleSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} amount={amount} tenureMonths={tenure} frequency={frequency} />
    </>
  );
};

export default LoanApplicationScreen;
