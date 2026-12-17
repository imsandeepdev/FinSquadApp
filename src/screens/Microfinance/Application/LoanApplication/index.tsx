import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppDropdown, AppIcon, AppText, AppTextInput, Callout, Card, ChipGroup, Field, NextStepCard, PartStepper, ScreenLayout,
  SegmentedControl, Toggle,
} from '../../../../components';
import { IconName } from '../../../../components/AppIcon';
import { KeyValueItem } from '../../../../components/KeyValueList';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { isSessionError } from '../../../../reduxSaga/Helper/apiHelper';
import { amountProblem, eligibleSchemes, utilisationGap } from '../../../../reduxSaga/Helper/loanHelper';
import { loanRequests } from '../../../../reduxSaga/Slice/loanSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { ApplicationBody, ApplicationView, LoanFrequency, Scheme as ApiScheme } from '../../../../reduxSaga/TypeRequest/loanTypes';
import { CustomerFile } from '../../../../reduxSaga/TypeRequest/onboardingTypes';
import { stageProps, STEP, TOTAL_STAGES } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { inStack, missingHint, useDirty } from '../../Onboarding/hooks';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useLoan } from '../../useStageApi';
import ScheduleSheet from '../ScheduleSheet';
import { DEMO_TODAY } from '../const';
import CoApplicantCard, { CO_APPLICANT_MAX_AGE, CO_APPLICANT_MIN_AGE, CoApplicantValues, relationLabel } from './CoApplicantCard';
import NomineeSection from './NomineeSection';
import QuoteBar from './QuoteBar';
import Review from './Review';
import SchemeCard from './SchemeCard';
import UtilisationSection from './UtilisationSection';
import { FREQUENCIES, FREQUENCY_HINT, LEADS_TO, PART_CARD, PART_LABELS, QUOTE_LABEL } from './const';
import { Nominee, Scheme, Utilisation } from './types';
import { Frequency, ageOn, amountOptions, buildQuote, insurancePremium, processingFee } from './utils';
import { getStyles } from './styles';

const OTHER = 'Other';
const ICON: Record<string, IconName> = { MF_INCOME_GEN: 'store', MF_AGRI_KISAN: 'sprout', MF_EMERGENCY: 'alert' };

/** API 19 scheme -> the scheme tile; the top of its range is what the income allows. */
const toTile = (x: ApiScheme): Scheme => ({
  value: String(x.id),
  name: x.name,
  icon: ICON[x.code] ?? 'file',
  min: x.minAmount,
  max: Math.max(x.minAmount, x.eligibleAmount),
  tenures: x.tenures,
});

/** Which part a server field error belongs to (VALIDATION `fields`). */
const partOfField = (field: string) => (field.startsWith('coApplicant') || field.startsWith('nominee') ? 1 : field.startsWith('utilisation') ? 2 : 0);

/**
 * Stage 3 · loan application, four guided parts: 1 Scheme · 2 People · 3 Loan use · 4 Review.
 * Opens with GET /application (19): schemes with the amount the income allows, the saved form.
 * "Save & continue" sends PUT /application (20); the server prices the quote and the next step is the center.
 */
const LoanApplicationScreen = () => {
  const { dispatch, file, loan, call } = useLoan();
  const read = call('fetchApplication');
  const view = loan.application && loan.application.customerId === file?.customer.id ? loan.application : null;

  useEffect(() => {
    if (file) dispatch(loanRequests.fetchApplication());
    // Once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!file) return <FileGate title="Loan application" />;
  if (!view) {
    return (
      <FileGate
        title="Loan application"
        loading={read.loading || !read.error}
        error={read.error}
        errorTitle="Could not load the loan application"
        onRetry={() => dispatch(loanRequests.fetchApplication())}
      />
    );
  }
  return <ApplicationForm file={file} view={view} />;
};

const ApplicationForm: React.FC<{ file: CustomerFile; view: ApplicationView }> = ({ file, view }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { dispatch, call } = useLoan();
  const onApiError = useApiError();
  const saving = call('saveApplication');

  const allowed = eligibleSchemes(view.schemes);
  const saved = view.form;
  const first = allowed.find(x => x.id === saved?.productId) ?? allowed[0] ?? view.schemes[0];

  const [schemeId, setSchemeId] = useState(first?.id ?? 0);
  const [amount, setAmount] = useState(saved?.amount ?? Math.min(first?.eligibleAmount ?? 0, 30000) ?? 0);
  const [tenure, setTenure] = useState(saved?.tenureMonths ?? first?.tenures[first.tenures.length - 1] ?? 12);
  const [frequency, setFrequency] = useState<Frequency>((saved?.frequency?.toLowerCase() as Frequency) ?? 'monthly');
  const [purpose, setPurpose] = useState(saved?.purpose ?? first?.purposes[0] ?? OTHER);
  const [purposeNote, setPurposeNote] = useState(saved?.purposeNote ?? '');
  const [coApplicant, setCoApplicant] = useState<CoApplicantValues>({
    name: saved?.coApplicant.name ?? '',
    relation: saved?.coApplicant.relation ?? view.relations[0] ?? 'HUSBAND',
    dob: saved?.coApplicant.dob ?? '',
    // The saved mobile comes back masked: keep it blank (= unchanged / borrower's) unless re-typed.
    mobile: '',
  });
  const [sameNominee, setSameNominee] = useState(saved?.nominee?.sameAsCoApplicant ?? true);
  const [nominee, setNominee] = useState<Nominee>({
    name: saved?.nominee?.name ?? '',
    dob: saved?.nominee?.dob ?? '',
    relation: saved?.nominee?.relation ? relationLabel(saved.nominee.relation) : 'Spouse',
    mobile: saved?.nominee?.mobile ?? '',
    guardianName: '',
    guardianRelation: '',
  });
  const [utilisation, setUtilisation] = useState<Utilisation>({
    asset: saved?.utilisation?.assetOrActivity ?? '',
    quotation: saved?.utilisation?.quotationAmount ? String(saved.utilisation.quotationAmount) : '',
    own: saved?.utilisation?.ownContribution != null ? String(saved.utilisation.ownContribution) : '',
    supplier: saved?.utilisation?.supplierName ?? '',
    extraIncome: saved?.utilisation?.expectedExtraIncome != null ? String(saved.utilisation.expectedExtraIncome) : '',
  });
  const [insured, setInsured] = useState(saved?.insurance ?? true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [part, setPart] = useState(0);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const { allowLeave } = useDiscardGuard(
    useDirty({ schemeId, amount, tenure, frequency, purpose, purposeNote, coApplicant, sameNominee, nominee, utilisation, insured }),
  );

  const scheme = view.schemes.find(x => x.id === schemeId) ?? first;
  const tile = scheme ? toTile(scheme) : null;
  const eligibleLimit = scheme?.eligibleAmount ?? 0;
  const options = useMemo(
    () => (tile ? amountOptions(tile.min, Math.max(tile.max, amount), scheme!.amountStep, eligibleLimit) : []),
    [tile, scheme, amount, eligibleLimit],
  );
  // Live preview only; the saved quote comes from the server (20).
  const quote = useMemo(() => buildQuote(amount || 1, tenure, frequency), [amount, tenure, frequency]);
  const premium = scheme?.insurancePercent ? Math.round((amount * scheme.insurancePercent) / 100) : insurancePremium(amount);
  const net = amount - processingFee(amount) - (insured ? premium : 0);
  const monthly = frequency === 'monthly';
  const needsUse = scheme?.utilisationRequired ?? true;
  const fieldMsg = (f: string) => serverError?.fields?.[f];

  const pickScheme = (value: string) => {
    const next = view.schemes.find(x => String(x.id) === value);
    if (!next) return;
    const snapped = Math.min(Math.max(next.minAmount, next.eligibleAmount), Math.max(next.minAmount, amount));
    setSchemeId(next.id);
    setAmount(snapped);
    if (snapped !== amount) toast.show(`Amount set to ${formatINR(snapped)} for ${next.name}`);
    setTenure(t => (next.tenures.includes(t) ? t : next.tenures[next.tenures.length - 1]));
    if (!next.purposes.includes(purpose)) setPurpose(next.purposes[0] ?? OTHER);
  };

  const coAge = ageOn(coApplicant.dob, DEMO_TODAY);
  const nomineeAge = ageOn(nominee.dob, DEMO_TODAY);
  const nomineeFirstName = (sameNominee ? coApplicant.name : nominee.name).split(' ')[0];
  const blockers = [
    amountProblem(scheme, amount) ??
      (purpose === OTHER && purposeNote.trim().length < 5 ? 'Write the purpose (at least 5 letters)' : undefined) ??
      fieldMsg('amount') ?? fieldMsg('tenureMonths') ?? fieldMsg('frequency') ?? fieldMsg('purpose') ?? undefined,
    missingHint([['Co-applicant name', coApplicant.name], ['Co-applicant date of birth', coApplicant.dob]]) ??
      (coAge !== null && (coAge < CO_APPLICANT_MIN_AGE || coAge > CO_APPLICANT_MAX_AGE)
        ? `The co-applicant must be ${CO_APPLICANT_MIN_AGE} to ${CO_APPLICANT_MAX_AGE}`
        : undefined) ??
      (sameNominee ? undefined : missingHint([['Nominee name', nominee.name], ['Nominee date of birth', nominee.dob]])) ??
      (!sameNominee && nomineeAge !== null && nomineeAge < 18 ? 'The nominee must be 18 or older' : undefined),
    needsUse
      ? missingHint([['Asset / activity', utilisation.asset], ['Quotation', utilisation.quotation], ['Own contribution', utilisation.own]])
      : undefined,
  ];
  const lastPart = PART_LABELS.length - 1;
  const stepBack = part > 0 ? () => setPart(p => p - 1) : undefined;
  useStepBack(stepBack);

  const body = (): ApplicationBody => ({
    productId: schemeId,
    amount,
    tenureMonths: tenure,
    frequency: frequency.toUpperCase() as LoanFrequency,
    purpose,
    ...(purpose === OTHER ? { purposeNote: purposeNote.trim() } : {}),
    insurance: insured,
    coApplicant: { name: coApplicant.name.trim(), relation: coApplicant.relation, dob: coApplicant.dob, mobile: coApplicant.mobile },
    nominee: sameNominee
      ? { sameAsCoApplicant: true }
      : { sameAsCoApplicant: false, name: nominee.name.trim(), relation: nominee.relation.toUpperCase(), dob: nominee.dob, mobile: nominee.mobile },
    ...(needsUse
      ? {
          utilisation: {
            assetOrActivity: utilisation.asset.trim(),
            quotationAmount: Number(utilisation.quotation) || 0,
            ownContribution: Number(utilisation.own) || 0,
            ...(utilisation.supplier.trim() ? { supplierName: utilisation.supplier.trim() } : {}),
            ...(utilisation.extraIncome ? { expectedExtraIncome: Number(utilisation.extraIncome) } : {}),
          },
        }
      : {}),
  });

  // Back to whoever opened this screen: the sent-back "Fix" loop returns to Application status, otherwise the hub.
  const leave = () => {
    allowLeave();
    if (inStack(navigation, MFI_ROUTES.APPLICATION_STATUS)) navigation.popTo(MFI_ROUTES.APPLICATION_STATUS, undefined, { merge: true });
    else navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true });
  };

  const save = () => {
    setServerError(null);
    dispatch(
      loanRequests.saveApplication(body(), {
        onSuccess: res => {
          const q = res.quote;
          toast.show(q ? `Saved · ${q.instalmentLabel} ${formatINR(q.instalment)} × ${q.instalments}` : 'Loan application saved');
          const gap = utilisationGap(res.flags);
          if (gap) toast.show(gap.message, { tone: 'warning' });
          leave();
        },
        onError: (e: ApiError) => {
          if (isSessionError(e)) return;
          setServerError(e);
          // A form error: open the part with the first wrong field.
          const field = Object.keys(e.fields ?? {})[0];
          if (field) {
            setPart(partOfField(field));
            toast.show(e.fields![field], { tone: 'danger' });
          } else {
            onApiError(e);
          }
        },
      }),
    );
  };

  const fromStatus = inStack(navigation, MFI_ROUTES.APPLICATION_STATUS);
  const purposeLine = purpose === OTHER ? `${OTHER} · ${purposeNote}` : purpose;
  const review = {
    loan: [
      { label: 'Scheme', value: scheme?.name ?? '–' },
      { label: 'Amount', value: formatINR(amount), bold: true },
      { label: 'Tenure', value: `${tenure} months` },
      { label: 'Repayment', value: FREQUENCIES.find(f => f.value === frequency)!.label },
      { label: QUOTE_LABEL[frequency], value: `${formatINR(quote.emi)} × ${quote.count - 1} + ${formatINR(quote.last)} last` },
      { label: 'Interest', value: `${formatINR(quote.interest)} · ${scheme?.interestRate ?? 24}%` },
      { label: 'You receive (about)', value: formatINR(net), bold: true, tone: 'success' },
    ] as KeyValueItem[],
    people: [
      { label: 'Co-applicant', value: `${coApplicant.name} (${relationLabel(coApplicant.relation).toLowerCase()})` },
      { label: 'Nominee', value: sameNominee ? `${coApplicant.name} (co-applicant)` : `${nominee.name} (${nominee.relation.toLowerCase()})` },
    ] as KeyValueItem[],
    use: [
      { label: 'Purpose', value: purposeLine },
      ...(needsUse
        ? [
            { label: 'Asset / activity', value: utilisation.asset },
            { label: 'Quotation', value: formatINR(Number(utilisation.quotation)) },
            { label: 'Own contribution', value: formatINR(Number(utilisation.own)) },
          ]
        : []),
      { label: 'Insurance', value: insured ? `${formatINR(premium)} · nominee ${nomineeFirstName}` : 'Not taken' },
    ] as KeyValueItem[],
  };

  const cycle = view.loanCycle > 1 ? `Cycle ${view.loanCycle}` : '1st cycle';
  return (
    <>
      <ScreenLayout
        title="Loan application"
        subtitle={`Step ${STEP.apply} of ${TOTAL_STAGES} · ${file.customer.name} · ${cycle}`}
        stage={stageProps(STEP.apply)}
        onBack={stepBack}
        footer={
          part < lastPart ? (
            <QuoteBar
              label={QUOTE_LABEL[frequency]}
              amount={formatINR(quote.emi)}
              lines={[
                `× ${quote.count - 1} + ${formatINR(quote.last)} last${monthly ? '' : ` · ${quote.count} in all`}`,
                `Interest ${formatINR(quote.interest)} · ${scheme?.interestRate ?? 24}%`,
                `You receive about ${formatINR(net)}`,
              ]}
              onSchedule={() => setScheduleOpen(true)}
              primaryLabel={`Next: ${PART_LABELS[part + 1]}`}
              onContinue={() => setPart(part + 1)}
              onBack={stepBack}
              blocker={blockers[part] ?? undefined}
              next={LEADS_TO[part]}
            />
          ) : (
            <ActionBar
              next={fromStatus ? 'Back to Application status' : `Step ${STEP.center} of ${TOTAL_STAGES} · Center`}
              hint={blockers.find(Boolean) ?? 'The server prices the final instalment'}
              actions={[
                { label: 'Back', onPress: stepBack },
                { label: 'Save & continue', onPress: save, loading: saving.loading, disabled: !!blockers.find(Boolean) },
              ]}
            />
          )
        }>
        <NextStepCard title={PART_CARD[part].title} description={PART_CARD[part].description} />
        <Card>
          <PartStepper parts={PART_LABELS} current={part} onPress={setPart} />
        </Card>
        {serverError && !serverError.fields && !saving.loading ? (
          <Callout tone={serverError.status === 0 ? 'warning' : 'danger'} icon="alert" title="Not saved" description={serverError.message} />
        ) : null}

        {part === 0 ? (
          <>
            {allowed.length ? null : (
              <Callout tone="danger" icon="xOct" title="No scheme fits this household" description="The income allows no scheme's minimum amount. Re-check the income assessment." />
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.rail} contentContainerStyle={s.railContent}>
              {allowed.map(x => (
                <SchemeCard key={x.id} scheme={toTile(x)} selected={x.id === schemeId} onPress={() => pickScheme(String(x.id))} />
              ))}
            </ScrollView>

            {tile ? (
              <Card>
                <AppText variant="display" num style={s.bigMoney}>{formatINR(amount)}</AppText>
                <AppText variant="xs" tone="muted">
                  {`${formatINR(tile.min)} – ${formatINR(tile.max)} · eligible ${formatINR(eligibleLimit)} · steps of ${formatINR(scheme!.amountStep)}`}
                </AppText>
                <AppDropdown
                  title="Loan amount"
                  required
                  sheetTitle="Choose loan amount"
                  value={String(amount)}
                  options={options}
                  onSelect={v => setAmount(Number(v))}
                  isError={!!amountProblem(scheme, amount)}
                  searchable
                  initialScrollToSelected
                />
                {amountProblem(scheme, amount) ? (
                  <View style={s.limitRow}>
                    <AppIcon name="alert" size={14} color={themeColor.tone.danger.fg} />
                    <AppText variant="xs" tone="danger" style={{ flex: 1 }}>{amountProblem(scheme, amount)}</AppText>
                  </View>
                ) : null}
                <Field label="Tenure" hint={fieldMsg('tenureMonths')}>
                  <ChipGroup
                    options={tile.tenures.map(m => ({ label: `${m} mo`, value: String(m) }))}
                    value={String(tenure)}
                    onChange={v => setTenure(Number(v))}
                  />
                </Field>
              </Card>
            ) : null}

            <Field
              label="Repayment frequency"
              style={{ marginTop: 0 }}
              hint={fieldMsg('frequency') ?? `${FREQUENCY_HINT[frequency]}${monthly ? '' : ` · ${quote.count} instalments`}`}>
              <SegmentedControl
                options={FREQUENCIES.filter(f => !scheme || scheme.frequencies.includes(f.value.toUpperCase() as LoanFrequency))}
                value={frequency}
                onChange={v => setFrequency(v as Frequency)}
              />
            </Field>
            <Callout tone="neutral" icon="calendar" description="Instalments fall on the center's meeting days: the center she joins must meet at this frequency." />

            <View style={s.purpose}>
              <AppDropdown title="Purpose *" sheetTitle="Purpose" value={purpose} options={[...(scheme?.purposes ?? []), OTHER]} onSelect={setPurpose} />
              {purpose === OTHER ? (
                <AppTextInput title="Purpose in words" required placeholder="5 to 300 letters" value={purposeNote} onChangeText={setPurposeNote} maxLength={300} />
              ) : null}
            </View>
          </>
        ) : null}

        {part === 1 ? (
          <>
            <CoApplicantCard
              values={coApplicant}
              onChange={patch => setCoApplicant(c => ({ ...c, ...patch }))}
              relations={view.relations}
              errors={{ name: fieldMsg('coApplicant.name'), dob: fieldMsg('coApplicant.dob'), mobile: fieldMsg('coApplicant.mobile') }}
            />
            <NomineeSection
              sameAsCoApplicant={sameNominee}
              onSameChange={setSameNominee}
              nominee={nominee}
              onChange={patch => setNominee(n => ({ ...n, ...patch }))}
              coApplicant={{ ...coApplicant, relation: relationLabel(coApplicant.relation) }}
            />
          </>
        ) : null}

        {part === 2 ? (
          <>
            {needsUse ? (
              <UtilisationSection
                values={utilisation}
                onChange={patch => setUtilisation(u => ({ ...u, ...patch }))}
                loanAmount={amount}
                emi={quote.emi}
                cycle={cycle}
              />
            ) : (
              <Callout tone="info" icon="info" description={`${scheme?.name ?? 'This scheme'} needs no loan-use details.`} />
            )}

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
