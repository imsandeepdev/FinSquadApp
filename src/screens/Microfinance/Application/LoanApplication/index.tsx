import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppDropdown, AppIcon, AppText, AppTextInput, Callout, Card, ChipGroup, InfoNote, NextStepCard, PartStepper, ScreenLayout,
  SegmentedControl,
} from '../../../../components';
import { KeyValueItem } from '../../../../components/KeyValueList';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { fieldError, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { missingDocuments } from '../../../../reduxSaga/Helper/common/documentHelper';
import { amountProblem, eligibleSchemes, relationLabel } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { applicationLocked } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { loanRequests } from '../../../../reduxSaga/Slice/loan/loanSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { ApplicationSaveResponse, ApplicationView, InsuranceCover } from '../../../../reduxSaga/TypeRequest/loan';
import { CustomerFile } from '../../../../reduxSaga/TypeRequest/onboarding';
import { stageProps, STEP, TOTAL_STAGES } from '../../const';
import DocumentList from '../../DocumentList';
import AddressCard from '../../Onboarding/AddressCard';
import FileGate from '../../Onboarding/FileGate';
import FormField from '../../Onboarding/FormField';
import { useDirty } from '../../Onboarding/hooks';
import { useFormDraft } from '../../useFormDraft';
import SaveError from '../../Onboarding/SaveError';
import { useFormError, useOpenNext } from '../../Onboarding/useOnboarding';
import { useLoan } from '../../useStageApi';
import ScheduleSheet from '../ScheduleSheet';
import CoApplicantCard from './CoApplicantCard';
import NomineeSection from './NomineeSection';
import QuoteBar from './QuoteBar';
import QuoteResult from './QuoteResult';
import Review from './Review';
import SchemeCard from './SchemeCard';
import UtilisationSection from './UtilisationSection';
import { COVER_LABEL, DOCUMENTS_PART, FREQUENCIES, FREQUENCY_HINT, LEADS_TO, OTHER, PART_CARD, PART_LABELS, QUOTE_LABEL } from './const';
import { allowedFrequencies, applicationBody, initialForm, loanAsks, ownMobile, partBlockers, partOfField, peopleProblems } from './form';
import { LoanForm } from './types';
import { Frequency, amountOptions, buildQuote, monthlyOf } from './utils';
import { getStyles } from './styles';

/**
 * Stage 3 · loan application. Opens with a fresh GET /application (19), because the schemes' fields and documents are panel
 * settings that can change any time. With the credit team it is read only.
 */
const LoanApplicationScreen = () => {
  const { dispatch, file, loan, call } = useLoan();
  const read = call('fetchApplication');
  const [fresh, setFresh] = useState(false);
  const view = fresh && loan.application?.customerId === file?.customer.id ? loan.application : null;

  const load = useCallback(() => {
    dispatch(loanRequests.fetchApplication(undefined, { onSuccess: () => setFresh(true) }));
  }, [dispatch]);
  useEffect(() => {
    if (file) load();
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
        onRetry={load}
      />
    );
  }
  return applicationLocked(file) ? <SentApplication file={file} view={view} /> : <ApplicationForm file={file} view={view} />;
};

const subtitleOf = (file: CustomerFile, view: ApplicationView) =>
  `Step ${STEP.apply} of ${TOTAL_STAGES} · ${file.customer.name} · ${view.loanCycle > 1 ? `Cycle ${view.loanCycle}` : '1st cycle'}`;

/** What the review card and the sent application show about the people and the use of the loan. */
const summaryOf = (form: LoanForm, view: ApplicationView) => {
  const scheme = view.schemes.find(x => x.id === form.productId);
  const asks = loanAsks(form, scheme);
  const use = form.utilisation;
  const money = (v: string) => formatINR(Number(v));
  const person = (name: string, relation: string) => `${name} (${relationLabel(relation).toLowerCase()})`;
  return {
    people: [
      { label: 'Co-applicant', value: asks.coGiven ? person(form.coApplicant.name, form.coApplicant.relation) : 'None' },
      { label: 'Nominee', value: !asks.nomineeGiven ? 'None' : asks.same ? `${form.coApplicant.name} (co-applicant)` : person(form.nominee.name, form.nominee.relation) },
    ] as KeyValueItem[],
    use: [
      { label: 'Purpose of loan', value: form.purpose === OTHER ? `${OTHER} · ${form.purposeNote}` : form.purpose },
      ...(asks.rules.shown('utilisation.assetOrActivity') && use.assetOrActivity ? [{ label: 'Details of the purpose', value: use.assetOrActivity }] : []),
      ...(asks.rules.shown('utilisation.quotationAmount') && use.quotationAmount ? [{ label: 'Quotation', value: money(use.quotationAmount) }] : []),
      ...(asks.rules.shown('utilisation.ownContribution') && use.ownContribution ? [{ label: 'Own contribution', value: money(use.ownContribution) }] : []),
      ...(asks.rules.shown('utilisation.supplierName') && use.supplierName ? [{ label: 'Supplier', value: use.supplierName }] : []),
      ...(asks.premium !== null ? [{ label: 'Insurance', value: asks.insured ? `${COVER_LABEL[form.insuranceCover]} · ${formatINR(asks.premium)}` : 'Not taken' }] : []),
    ] as KeyValueItem[],
  };
};

/** Submitted or decided: the saved form, its price and documents, nothing to change. */
const SentApplication: React.FC<{ file: CustomerFile; view: ApplicationView }> = ({ file, view }) => {
  const openNext = useOpenNext();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const form = useMemo(() => initialForm(view), [view]);
  const scheme = view.schemes.find(x => x.id === form.productId);
  const documents = file.loanDocuments ?? scheme?.documents ?? [];
  const q = view.quote;
  return (
    <>
      <ScreenLayout
        title="Loan application"
        subtitle={subtitleOf(file, view)}
        stage={stageProps(STEP.apply)}
        footer={<ActionBar actions={[{ label: 'See the status', icon: 'arrowRight', onPress: () => openNext(file) }]} />}>
        <InfoNote icon="lock">{`${view.application?.applicationNo ?? 'The application'} is ${file.application?.status}: it can no longer be changed.`}</InfoNote>
        {q ? <QuoteResult quote={q} flags={[]} onSchedule={() => setScheduleOpen(true)} /> : null}
        {view.form ? <Review {...summaryOf(form, view)} /> : null}
        {documents.length ? <DocumentList customerId={file.customer.id} documents={documents} readOnly /> : null}
      </ScreenLayout>
      {q ? <ScheduleSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} amount={q.amount} tenureMonths={q.tenureMonths} schedule={q.schedule} /> : null}
    </>
  );
};

/**
 * Three guided steps (25 Dec 2026): 1 Scheme & use · 2 People, with the last 4 digits and the photos of their Aadhaar · 3 Documents,
 * with the instalment. No tenure is chosen for the agent. The chosen scheme's `fields` decide what is drawn,
 * starred and sent. "Save & see the instalment" (20) shows the server's quote; Continue opens the screen it names.
 */
const ApplicationForm: React.FC<{ file: CustomerFile; view: ApplicationView }> = ({ file, view }) => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { dispatch, call } = useLoan();
  const { formError, report, clearFormError } = useFormError();
  const openNext = useOpenNext();
  const occupations = useAppSelector(st => st.master.lookups?.occupation) ?? [];
  const saving = call('saveApplication');

  const centerFrequency = file.center?.meetingFrequency;
  const [form, setForm] = useState(() => initialForm(view, centerFrequency));
  const [part, setPart] = useState(route.params?.part === 'documents' ? DOCUMENTS_PART : 0);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<ApplicationSaveResponse | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [today] = useState(() => new Date());
  const dirty = useDirty(form) && !result;
  const { allowLeave } = useDiscardGuard(dirty);
  // A draft kept before 25 Dec 2026 has `insurance` and no Aadhaar digits: what it lacks stays as the form has it.
  useFormDraft(`application.${file.customer.id}`, form, dirty, d =>
    setForm(f => ({ ...f, ...d, insuranceCover: d.insuranceCover ?? f.insuranceCover, coApplicant: { ...f.coApplicant, ...d.coApplicant }, nominee: { ...f.nominee, ...d.nominee } })),
  );

  const set = (patch: Partial<LoanForm>) => setForm(f => ({ ...f, ...patch }));
  const { amount, tenureMonths: tenure, frequency } = form;
  // A repeat loan's last form (`previous`) keeps the co-applicant's and nominee's numbers when sent blank.
  const saved = view.form ?? view.previous;
  const scheme = view.schemes.find(x => x.id === form.productId);
  const asks = loanAsks(form, scheme);
  const frequencies = allowedFrequencies(scheme, centerFrequency);
  const options = useMemo(
    () => (scheme ? amountOptions(scheme.minAmount, Math.max(scheme.minAmount, scheme.eligibleAmount, amount), scheme.amountStep, scheme.eligibleAmount) : []),
    [scheme, amount],
  );
  // Live preview only; the final instalment and fees come from the server (20).
  const quote = useMemo(
    () => buildQuote(amount || 1, tenure || 1, frequency, scheme?.interestRate),
    [amount, tenure, frequency, scheme?.interestRate],
  );
  const canPay = view.maxAffordableInstalment;
  const monthly = monthlyOf(quote.emi, frequency);
  const tooHigh = !!tenure && canPay !== null && monthly > canPay;

  const problems = peopleProblems(form, asks, today);
  const local: Record<string, string | undefined> = {
    'coApplicant.dob': problems.coDob,
    'coApplicant.mobile': form.coApplicant.mobile.length === 10 ? problems.coMobile : undefined,
    'nominee.dob': problems.nomineeDob,
    'nominee.mobile': form.nominee.mobile.length === 10 ? problems.nomineeMobile : undefined,
    'coApplicant.aadhaarLast4': problems.coAadhaar,
    'nominee.aadhaarLast4': problems.nomineeAadhaar,
  };
  const errorOf = (field: string) => fieldError(serverError, field) ?? local[field];
  const blockers = partBlockers(form, scheme, today, {
    coMobile: form.coApplicant.sharesBorrowerMobile ? undefined : ownMobile(saved?.coApplicant),
    nomineeMobile: saved?.nominee?.sameAsCoApplicant ? undefined : saved?.nominee?.mobile,
  });
  const blocker = blockers.find(Boolean);

  const pickScheme = (id: number) => {
    const next = view.schemes.find(x => x.id === id);
    if (!next) return;
    const snapped = amountProblem(next, amount) ? next.minAmount : amount;
    const allowed = allowedFrequencies(next, centerFrequency);
    if (snapped !== amount) toast.show(`Amount set to ${formatINR(snapped)} for ${next.name}`);
    set({
      productId: id,
      amount: snapped,
      // Never chosen for the agent: a tenure the new scheme does not have is asked again.
      tenureMonths: next.tenures.includes(tenure) ? tenure : 0,
      frequency: allowed.includes(frequency) ? frequency : allowed[allowed.length - 1] ?? frequency,
      purpose: form.purpose === OTHER || next.purposes.includes(form.purpose) ? form.purpose : next.purposes[0] ?? OTHER,
    });
  };

  const lastPart = PART_LABELS.length - 1;
  const stepBack = result ? () => setResult(null) : part > 0 ? () => setPart(p => p - 1) : undefined;
  useStepBack(stepBack);

  const save = () => {
    setServerError(null);
    clearFormError();
    dispatch(
      loanRequests.saveApplication(applicationBody(form, scheme), {
        onSuccess: res => {
          toast.show('Loan application saved');
          setResult(res);
        },
        onError: (e: ApiError) => {
          if (isSessionError(e)) return;
          setServerError(e);
          report(e);
          // A form error: open the part with the first wrong field.
          const field = Object.keys(e.fields ?? {})[0];
          if (field) setPart(partOfField(field));
        },
      }),
    );
  };

  if (result) {
    const q = result.quote;
    const missing = missingDocuments(result.loanDocuments ?? scheme?.documents);
    return (
      <>
        <ScreenLayout
          title="Loan application"
          subtitle={subtitleOf(file, view)}
          stage={stageProps(STEP.apply)}
          onBack={stepBack}
          footer={
            <ActionBar
              hint={result.nextAction?.text}
              actions={[
                { label: 'Change', onPress: () => setResult(null) },
                { label: 'Continue', icon: 'arrowRight', onPress: () => { allowLeave(); openNext(result); } },
              ]}
            />
          }>
          <NextStepCard state="done" title="Saved" description="Tell the customer the instalment, the full cost and what she gets in hand." />
          {q ? <QuoteResult quote={q} flags={result.flags ?? []} onSchedule={() => setScheduleOpen(true)} /> : null}
          {missing.length ? (
            <Callout
              tone="warning"
              icon="folder"
              title="Documents still needed"
              description={`${missing.map(d => d.name).join(', ')}. Needed before the customer confirms the loan.`}
              action={{ label: 'Add documents', onPress: () => { setResult(null); setPart(DOCUMENTS_PART); } }}
            />
          ) : null}
        </ScreenLayout>
        {q ? <ScheduleSheet visible={scheduleOpen} onClose={() => setScheduleOpen(false)} amount={q.amount} tenureMonths={q.tenureMonths} schedule={q.schedule} /> : null}
      </>
    );
  }

  const amountError = fieldError(serverError, 'amount') ?? amountProblem(scheme, amount);
  const review = {
    loan: [
      { label: 'Scheme', value: scheme?.name ?? '–' },
      { label: 'Amount', value: formatINR(amount), bold: true },
      { label: 'Tenure', value: tenure ? `${tenure} months` : 'Not chosen' },
      { label: 'Repayment', value: FREQUENCIES.find(f => f.value === frequency)!.label },
      { label: QUOTE_LABEL[frequency], value: `${formatINR(quote.emi)} × ${quote.count - 1} + ${formatINR(quote.last)} last` },
      { label: 'Interest', value: `${formatINR(quote.interest)} · ${scheme?.interestRate ?? 0}%` },
      { label: 'Fees and cash in hand', value: 'Shown after saving' },
    ] as KeyValueItem[],
    ...summaryOf(form, view),
  };
  const documents = scheme?.documents ?? [];
  // Both sides of each Aadhaar card; the nominee who is the co-applicant has no card of her own to add.
  const coCards = asks.coAadhaar ? scheme?.peopleDocuments?.coApplicant ?? [] : [];
  const nomineeCards = asks.nomineeAadhaar ? scheme?.peopleDocuments?.nominee ?? [] : [];

  return (
    <>
      <ScreenLayout
        title="Loan application"
        subtitle={subtitleOf(file, view)}
        stage={stageProps(STEP.apply)}
        onBack={stepBack}
        footer={
          part < lastPart ? (
            <QuoteBar
              label={QUOTE_LABEL[frequency]}
              amount={tenure ? formatINR(quote.emi) : '–'}
              lines={tenure ? [`× ${quote.count - 1} + ${formatINR(quote.last)} last`, `Interest ${formatINR(quote.interest)} · ${scheme?.interestRate ?? 0}%`] : ['Choose the tenure to see the instalment']}
              onSchedule={() => setScheduleOpen(true)}
              primaryLabel={`Next: ${PART_LABELS[part + 1]}`}
              onContinue={() => setPart(part + 1)}
              onBack={stepBack}
              blocker={blockers[part]}
              next={LEADS_TO[part]}
            />
          ) : (
            <ActionBar
              hint={formError ? <SaveError error={formError} onClose={() => { clearFormError(); setServerError(null); }} /> : blocker ?? 'The server prices the final instalment'}
              layout="row"
              actions={[
                { label: 'Back', icon: 'chevLeft', onPress: stepBack },
                { label: 'Save & see the instalment', onPress: save, loading: saving.loading, disabled: !!blocker },
              ]}
            />
          )
        }>
        <NextStepCard title={PART_CARD[part].title} description={PART_CARD[part].description} />
        <Card>
          <PartStepper parts={PART_LABELS} current={part} onPress={setPart} />
        </Card>
        {view.problems?.length ? (
          <Callout tone="warning" icon="alert" title="This scheme’s settings changed · check and save again" description={view.problems.join('\n')} />
        ) : null}
        {/* No internet stays here; any other refused save is the card above Save (SaveError), not shown twice. */}
        {serverError && !serverError.fields && !formError && !saving.loading ? (
          <Callout tone={serverError.status === 0 ? 'warning' : 'danger'} icon="alert" title="Not saved" description={serverError.message} />
        ) : null}

        {part === 0 ? (
          <>
            {eligibleSchemes(view.schemes).length ? null : (
              <Callout
                tone="danger"
                icon="xOct"
                title="No scheme fits this household"
                description="The income allows no scheme's minimum amount. Re-check the income assessment."
                action={{ label: 'Open income assessment', onPress: () => navigation.navigate(MFI_ROUTES.INCOME_ASSESSMENT) }}
              />
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.rail} contentContainerStyle={s.railContent}>
              {view.schemes.map(x => (
                <SchemeCard key={x.id} scheme={x} selected={x.id === form.productId} onPress={() => pickScheme(x.id)} />
              ))}
            </ScrollView>
            {errorOf('productId') ? <AppText variant="xs" tone="danger">{errorOf('productId')}</AppText> : null}

            {scheme ? (
              <Card>
                <AppText variant="display" num style={s.bigMoney}>{formatINR(amount)}</AppText>
                <AppText variant="xs" tone="muted">
                  {`${formatINR(scheme.minAmount)} to ${formatINR(scheme.eligibleAmount)} for this household · steps of ${formatINR(scheme.amountStep)}`}
                </AppText>
                {scheme.eligibleNote ? <AppText variant="xs" tone="warning" bold>{scheme.eligibleNote}</AppText> : null}
                {view.previous && !view.form ? <AppText variant="xs" tone="info">Filled from the last loan · ask the customer the amount</AppText> : null}
                <AppDropdown
                  title="Loan amount"
                  required
                  sheetTitle="Choose loan amount"
                  value={String(amount)}
                  options={options}
                  onSelect={v => set({ amount: Number(v) })}
                  isError={!!amountError}
                  searchable
                  initialScrollToSelected
                />
                {amountError ? (
                  <View style={s.limitRow}>
                    <AppIcon name="alert" size={14} color={themeColor.tone.danger.fg} />
                    <AppText variant="xs" tone="danger" style={{ flex: 1 }}>{amountError}</AppText>
                  </View>
                ) : null}
                <FormField
                  label="Tenure"
                  required
                  error={
                    errorOf('tenureMonths') ??
                    (tooHigh ? `About ${formatINR(monthly)} a month, but she can pay ${formatINR(canPay!)}. Choose a longer tenure or a lower amount.` : undefined)
                  }>
                  <ChipGroup options={scheme.tenures.map(m => ({ label: `${m} mo`, value: String(m) }))} value={String(tenure)} onChange={v => set({ tenureMonths: Number(v) })} />
                </FormField>
                <FormField label="Repayment frequency" required error={errorOf('frequency')}>
                  <SegmentedControl
                    options={FREQUENCIES.filter(f => frequencies.includes(f.value))}
                    value={frequency}
                    onChange={v => set({ frequency: v as Frequency })}
                  />
                </FormField>
                <AppText variant="xs" tone="muted">
                  {centerFrequency
                    ? `${file.center?.name ?? 'Her center'} meets at this frequency, so the loan must too.`
                    : `${FREQUENCY_HINT[frequency]} · ${quote.count} instalments. Her center must meet at this frequency.`}
                </AppText>
              </Card>
            ) : null}

            <View style={s.purpose}>
              <AppDropdown
                title="Purpose of loan"
                required
                sheetTitle="Purpose of loan"
                value={form.purpose}
                options={[...(scheme?.purposes ?? []).filter(p => p !== OTHER), OTHER]}
                onSelect={purpose => set({ purpose })}
                isError={!!errorOf('purpose')}
                errorMessage={errorOf('purpose')}
              />
              {form.purpose === OTHER ? (
                <AppTextInput
                  title="Purpose in words"
                  required
                  placeholder="5 to 300 letters"
                  value={form.purposeNote}
                  onChangeText={purposeNote => set({ purposeNote })}
                  maxLength={300}
                  isError={!!errorOf('purposeNote')}
                  errorMessage={errorOf('purposeNote')}
                />
              ) : null}
            </View>

            {asks.covers.length ? (
              <Card>
                <View style={s.insurance}>
                  <View style={s.insuranceTile}>
                    <AppIcon name="shield" size={20} color={themeColor.primaryLightText} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="sm" bold>Credit-life insurance</AppText>
                    <AppText variant="xs" tone="muted">
                      {`Single covers the customer${asks.covers.some(c => c.cover === 'DOUBLE') ? ', Double the co-applicant too' : ''}. Insurance needs a nominee.`}
                    </AppText>
                  </View>
                </View>
                <FormField label="Insurance" required error={errorOf('insuranceCover') ?? errorOf('insurance')}>
                  <SegmentedControl
                    options={[
                      { label: COVER_LABEL.NONE, value: 'NONE' },
                      ...asks.covers.map(c => ({ label: `${COVER_LABEL[c.cover]} · ${formatINR(c.premium)}`, value: c.cover })),
                    ]}
                    value={asks.insured ? form.insuranceCover : 'NONE'}
                    onChange={v => set({ insuranceCover: v as InsuranceCover })}
                  />
                </FormField>
              </Card>
            ) : null}

            {asks.useShown ? (
              <UtilisationSection
                values={form.utilisation}
                onChange={patch => setForm(f => ({ ...f, utilisation: { ...f.utilisation, ...patch } }))}
                rules={asks.rules}
                loanAmount={amount}
                errorOf={errorOf}
              />
            ) : (
              <Callout tone="info" icon="info" description={`${scheme?.name ?? 'This scheme'} needs no loan-use details.`} />
            )}
          </>
        ) : null}

        {part === 1 ? (
          <>
            {asks.coShown ? (
              <CoApplicantCard
                values={form.coApplicant}
                onChange={patch => setForm(f => ({ ...f, coApplicant: { ...f.coApplicant, ...patch } }))}
                asks={asks}
                relations={view.relations}
                occupations={occupations}
                savedMobile={ownMobile(saved?.coApplicant)}
                today={today}
                errorOf={errorOf}
              />
            ) : null}
            {asks.nomineeShown ? (
              <NomineeSection
                asks={asks}
                onSameChange={sameNominee => set({ sameNominee })}
                values={form.nominee}
                onChange={patch => setForm(f => ({ ...f, nominee: { ...f.nominee, ...patch } }))}
                coApplicant={form.coApplicant}
                relations={view.relations}
                savedMobile={saved?.nominee?.sameAsCoApplicant ? undefined : saved?.nominee?.mobile}
                today={today}
                errorOf={errorOf}
              />
            ) : null}
            {coCards.length || nomineeCards.length ? (
              <InfoNote icon="lock">Before each photo, cover the first 8 digits of the Aadhaar number. The photos are needed to confirm the loan, not to save this form.</InfoNote>
            ) : null}
            {coCards.length ? <DocumentList customerId={file.customer.id} documents={coCards} onChanged={() => dispatch(loanRequests.fetchApplication())} /> : null}
            {nomineeCards.length ? <DocumentList customerId={file.customer.id} documents={nomineeCards} onChanged={() => dispatch(loanRequests.fetchApplication())} /> : null}
            {!asks.coShown && !asks.nomineeShown ? (
              <Callout tone="info" icon="info" description={`${scheme?.name ?? 'This scheme'} needs no co-applicant or nominee.`} />
            ) : null}
          </>
        ) : null}

        {part === lastPart ? <Review {...review} onSchedule={() => setScheduleOpen(true)} /> : null}
        {part === lastPart ? <AddressCard file={file} /> : null}

        {part === DOCUMENTS_PART ? (
          <>
            {documents.length ? (
              // 19 again after every change: the scheme's list there carries the new status.
              <DocumentList customerId={file.customer.id} documents={documents} onChanged={() => dispatch(loanRequests.fetchApplication())} />
            ) : null}
          </>
        ) : null}

      </ScreenLayout>

      <ScheduleSheet
        visible={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        amount={amount}
        tenureMonths={tenure}
        schedule={quote.rows.map(r => ({ no: r.n, instalment: r.amount, principal: r.principal, interest: r.interest, balance: r.balance }))}
      />
    </>
  );
};

export default LoanApplicationScreen;
