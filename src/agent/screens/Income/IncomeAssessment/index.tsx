import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, ActionBarAction, AppIcon, AppText, Card, NextStepCard, PartStepper, ScreenLayout } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { useFormDraft } from '../../useFormDraft';
import { useStepBack } from '../../../../common/utils/hooks/useStepBack';
import { formatINR } from '../../../../common/utils/format';
import { isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { fieldRules } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { failedIncomeRules, incomeRefused } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { applicationLocked, targetForError } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { loanRequests } from '../../../../reduxSaga/Slice/loan/loanSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { IncomeView } from '../../../../reduxSaga/TypeRequest/loan';
import { CustomerFile } from '../../../../reduxSaga/TypeRequest/onboarding';
import { stageProps, STEP, TOTAL_STAGES } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import SaveError from '../../Onboarding/SaveError';
import { useBaseVersion, useFormError, useOpenNext } from '../../Onboarding/useOnboarding';
import { useLoan } from '../../useStageApi';
import {
  BLANK_DETAILS, BLANK_EARNER, CATEGORIES, DETAIL_FIELDS, INCOME_LOOKUPS, MAX_ACTIVITIES, MAX_MEMBERS, NEXT_LABEL, PART_LABELS, SCENARIOS, SECTIONS, STEP_CARD,
} from './const';
import { Activity, Category, DetailKey, Draft, Earner, Scenario, Section, Values } from './types';
import { activityTotals, assess, num } from './utils';
import {
  IncomeForm as FormValues, blankForm, bureauRows, earnerProblems, fromIncomeAssessment, fromServerResult, incomeFieldErrors, isBlankEarner, toIncomeBody,
} from './api';
import ActivitySection from './ActivitySection';
import AddActivitySheet, { NewActivity } from './AddActivitySheet';
import EarnerCard from './EarnerCard';
import ExpensesSection from './ExpensesSection';
import HouseholdSection from './HouseholdSection';
import MembersSection from './MembersSection';
import ResultSection from './ResultSection';
import { styles } from './styles';

/**
 * Stage 2 · Household Income, 4 steps: income (her salary or business, other earners, other income) -> co-applicant ->
 * expenses (business and home) -> result. One save, at the end of step 3; the steps before it stay on the phone.
 * Opens with a fresh GET /income (17): the saved assessment pre-fills the form, a new customer starts blank.
 * Lists come from lookups.income, the levels of the business details from `fields`.
 * "Check eligibility" saves with PUT /income (18); the server's result decides. A refusal still saves (200).
 */
const IncomeAssessmentScreen = () => {
  const navigation = useNavigation<any>();
  const { dispatch, file, loan, call } = useLoan();
  const read = call('fetchIncome');
  const [fresh, setFresh] = useState(false);
  const view = fresh && loan.income?.customerId === file?.customer.id ? loan.income : null;

  const id = file?.customer.id;
  const load = useCallback(() => {
    const readIncome = () => dispatch(loanRequests.fetchIncome(undefined, { onSuccess: () => setFresh(true) }));
    // The customer file first: the form's version (X-Base-Version) must be as new as the income it is filled from.
    if (id === undefined) readIncome();
    else dispatch(onboardingRequests.getCustomer(id, { onSuccess: readIncome, onError: readIncome }));
  }, [dispatch, id]);
  useEffect(() => {
    if (file) load();
    // Once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!file) return <FileGate title="Household Income" />;
  if (!view) {
    // 17 answers STEP_OUT_OF_ORDER (screen CREDIT_CHECK) until a credit check passed: offer that screen.
    const fix = targetForError(read.error, file);
    return (
      <FileGate
        title="Household Income"
        loading={read.loading || !read.error}
        error={read.error}
        errorTitle="Could not load the income assessment"
        onRetry={load}
        fix={fix ? { label: 'Open that step', onPress: () => navigation.navigate(fix.route, fix.params) } : undefined}
      />
    );
  }
  return <IncomeForm file={file} view={view} />;
};

const NO_ERRORS: ReturnType<typeof incomeFieldErrors> = { activities: {}, codes: {}, people: {} };

const IncomeForm: React.FC<{ file: CustomerFile; view: IncomeView }> = ({ file, view }) => {
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const { dispatch, call } = useLoan();
  const { formError: saveError, report, clearFormError } = useFormError();
  useBaseVersion(file, 'income');
  const openNext = useOpenNext();
  const master = useAppSelector(st => st.master.lookups);
  const lookups = master?.income ?? INCOME_LOOKUPS;
  const rules = fieldRules(view.fields);
  const saving = call('saveIncome');

  // A saved assessment pre-fills the form; `scenario` fills it with a demo household.
  const scenario: Scenario | undefined = route.params?.scenario;
  const initial = useRef<FormValues>(
    view.income ? fromIncomeAssessment(view.income, lookups) : scenario ? SCENARIOS[scenario] : blankForm(),
  ).current;
  const bureau = bureauRows(view.bureau);

  const [section, setSection] = useState<Section>('activity');
  const [activities, setActivities] = useState<Activity[]>(initial.activities);
  const [currentId, setCurrentId] = useState(initial.activities[0].id);
  const [members, setMembers] = useState<Earner[]>(initial.members);
  // `fields.coIncome` hidden (28 Dec 2026): no Co-applicant step; the spouse is then written as an earning member.
  const coIncome = rules.shown('coIncome');
  const sections = coIncome ? SECTIONS : SECTIONS.filter(sec => sec !== 'coApplicant');
  const [coApplicant, setCoApplicant] = useState<Earner>(coIncome ? initial.coApplicant : BLANK_EARNER);
  const [otherIncome, setOtherIncome] = useState<Values>(initial.otherIncome);
  const [household, setHousehold] = useState<Values>(initial.household);
  const [notInBureau, setNotInBureau] = useState(initial.notInBureau);
  const [sheet, setSheet] = useState(false);
  const [attempted, setAttempted] = useState(false);
  // A server VALIDATION message (18 `fields`), shown until the entries change.
  const [serverMsg, setServerMsg] = useState<string | undefined>();
  // The same messages under their own lines.
  const [fieldErrors, setFieldErrors] = useState(NO_ERRORS);
  // Edits of a category are kept while the officer flips through the tabs.
  const drafts = useRef<Record<string, Draft>>({});

  // The result shown is the server's for exactly these entries; any edit after it needs a new check.
  const form: FormValues = { activities, members, coApplicant, otherIncome, household, notInBureau };
  const snapshot = initialSnapshot(form);
  const [savedSnapshot, setSavedSnapshot] = useState(view.income ? snapshot : '');
  const serverResult = file.income?.result ?? view.income?.result ?? null;
  const resultFresh = !!serverResult && snapshot === savedSnapshot;
  const dirty = snapshot !== (savedSnapshot || initialSnapshot(initial));
  const { allowLeave } = useDiscardGuard(dirty);
  useFormDraft(scenario ? null : `income.${file.customer.id}`, form, dirty, d => {
    setActivities(d.activities);
    setCurrentId(d.activities[0].id);
    // A draft kept before 25 Dec 2026 has no earners.
    setMembers(d.members ?? []);
    setCoApplicant(d.coApplicant ?? BLANK_EARNER);
    setOtherIncome(d.otherIncome);
    setHousehold(d.household);
    setNotInBureau(d.notInBureau);
  });

  const current = activities.find(a => a.id === currentId) ?? activities[0];
  const relations = lookups.relations ?? INCOME_LOOKUPS.relations!;
  const maxMembers = lookups.maxMembers ?? MAX_MEMBERS;
  const local = assess({ ...form, relations, bureau, applied: 0 });
  const fresh = resultFresh && serverResult ? serverResult : null;
  const r = fresh ? fromServerResult(fresh, local, activities) : local;
  const eligible = !!fresh?.eligible;
  const index = sections.indexOf(section);
  // 18 answers APPLICATION_SUBMITTED once the application went to credit: the income is read-only then.
  const submitted = applicationLocked(file);
  const nameOf = (a: Activity) =>
    a.category === 'salary'
      ? a.details.job.trim() || 'Salary'
      : lookups.activityTypes.find(o => o.code === a.details.type)?.label ?? (a.details.type || CATEGORIES[a.category].label);

  useEffect(() => {
    setServerMsg(undefined);
    setFieldErrors(NO_ERRORS);
  }, [snapshot]);

  const patch = (id: number, fn: (a: Activity) => Activity) => setActivities(list => list.map(a => (a.id === id ? fn(a) : a)));
  const setValue = (id: number, key: string, value: string) => patch(id, a => ({ ...a, values: { ...a.values, [key]: value } }));
  const setDetail = (key: DetailKey, value: string) => patch(current.id, a => ({ ...a, details: { ...a.details, [key]: value } }));
  const setCategory = (category: Category) => {
    if (category === current.category) return;
    drafts.current[`${current.id}-${current.category}`] = { details: current.details, values: current.values };
    patch(current.id, a => ({ ...a, category, ...(drafts.current[`${a.id}-${category}`] ?? { details: BLANK_DETAILS, values: {} }) }));
  };
  const addActivity = ({ category, type }: NewActivity) => {
    const id = Math.max(...activities.map(a => a.id)) + 1;
    setActivities(list => [...list, { id, category, details: { ...BLANK_DETAILS, type }, values: {} }]);
    setCurrentId(id);
    setSheet(false);
  };
  const addMember = () => setMembers(list => [...list, { ...BLANK_EARNER, id: Math.max(0, ...list.map(m => m.id)) + 1 }]);
  const patchMember = (id: number, change: Partial<Earner>) => setMembers(list => list.map(m => (m.id === id ? { ...m, ...change } : m)));

  const problem = (at: Section = section): string | undefined => {
    if (at === 'activity') {
      for (const a of activities) {
        if (a.category === 'salary') {
          if (a.details.employer.trim().length < 2) return 'Enter the employer for the salary.';
          if (a.details.job.trim().length < 2) return 'Enter the job for the salary.';
          if (activityTotals(a).gross <= 0) return 'Enter the salary of a month.';
          continue;
        }
        if (!a.details.type) return `Choose the activity type for ${nameOf(a)}.`;
        const missing = (Object.keys(DETAIL_FIELDS) as DetailKey[]).find(k => DETAIL_FIELDS[k].level && rules.needed(DETAIL_FIELDS[k].level!) && !a.details[k]);
        if (missing) return `Fill ${DETAIL_FIELDS[missing].label.toLowerCase()} for ${nameOf(a)}.`;
        if (activityTotals(a).gross <= 0) return `Enter the income for ${nameOf(a)}.`;
      }
    }
    if (at === 'activity') {
      const n = members.findIndex(m => Object.keys(earnerProblems(m)).length);
      if (n >= 0) return `Earner ${n + 1}: ${Object.values(earnerProblems(members[n]))[0]}.`;
    }
    // No co-applicant is fine; a started one must be complete.
    if (at === 'coApplicant' && !isBlankEarner(coApplicant) && Object.keys(earnerProblems(coApplicant)).length) {
      return `Co-applicant: ${Object.values(earnerProblems(coApplicant))[0]}.`;
    }
    if (at === 'expenses' && !num(household.FOOD)) return 'Enter the monthly food and groceries cost.';
    return undefined;
  };
  const error = attempted ? problem() : undefined;

  const go = (to: Section) => {
    setAttempted(false);
    setSection(to);
  };

  /** 18: the server checks and saves; the result page shows its answer. */
  const check = () => {
    const bad = sections.filter(sec => sec !== 'result').find(sec => problem(sec));
    if (bad) {
      go(bad);
      setAttempted(true);
      return;
    }
    const body = toIncomeBody(form, rules);
    clearFormError();
    dispatch(
      loanRequests.saveIncome(body, {
        onSuccess: res => {
          setSavedSnapshot(snapshot);
          go('result');
          if (incomeRefused(res.income)) toast.show('Assessment saved · not eligible', { tone: 'warning' });
        },
        onError: e => {
          if (isSessionError(e)) return;
          // Form error: open the step of the first wrong field. The doc: activities, members, otherIncome = 1; coApplicant = 2; the rest = 3.
          const field = Object.keys(e.fields ?? {})[0];
          if (!field) return report(e);
          const n = /^activities\.(\d+)/.exec(field);
          if (n && activities[Number(n[1])]) setCurrentId(activities[Number(n[1])].id);
          go(/^(activities|members|otherIncome)/.test(field) ? 'activity' : field.startsWith('coApplicant') && coIncome ? 'coApplicant' : 'expenses');
          setServerMsg(e.fields![field]);
          setFieldErrors(incomeFieldErrors(e.fields!, body, activities));
        },
      }),
    );
  };

  const next = () => {
    if (problem()) setAttempted(true);
    else if (section === 'expenses') check();
    else go(sections[index + 1]);
  };
  const stepBack = index > 0 ? () => go(sections[index - 1]) : undefined;
  useStepBack(stepBack);

  const toLoan = file.nextAction?.screen === 'LOAN_APPLICATION';
  const proceed = () => {
    allowLeave();
    openNext(file);
  };
  const recheck: ActionBarAction = { label: 'Re-check entries', onPress: () => go('activity') };
  const failed = fresh ? failedIncomeRules({ result: fresh }) : [];

  let actions: ActionBarAction[];
  let hint: React.ReactNode;
  let nextStep: string | undefined;
  if (section !== 'result') {
    actions = [
      {
        label: section === 'activity' && !coIncome ? NEXT_LABEL.coApplicant : NEXT_LABEL[section],
        onPress: next,
        loading: saving.loading,
        disabled: section === 'expenses' && submitted,
      },
    ];
    nextStep = STEP_CARD[section === 'activity' && !coIncome ? 'coApplicant' : section].leadsTo;
    if (section === 'expenses' && submitted) hint = 'Application already submitted · the income can no longer change';
  } else if (!resultFresh) {
    actions = [{ label: 'Check eligibility', onPress: check, loading: saving.loading, disabled: submitted }];
    hint = submitted ? 'Application already submitted · the income can no longer change' : 'Entries changed · check again to save';
  } else if (!eligible) {
    actions = [recheck];
    hint = r.incomeOk ? 'Saved · not eligible for a group loan' : 'Over the income limit · ask your Branch Manager about other products';
  } else {
    actions = [{ label: toLoan ? 'Continue to loan application' : 'Continue', icon: 'arrowRight', onPress: proceed }];
    hint = `Saved · version ${file.income?.version ?? view.income?.version ?? 1}`;
    nextStep = toLoan ? `Step ${STEP.apply} of ${TOTAL_STAGES} · Loan application` : file.nextAction?.text;
  }
  const formError = error ?? serverMsg;
  /** Messages under one person's inputs: what is missing once Next was tried, then the server's ("members.0.name"). */
  const personErrors = (e: Earner, prefix: string, tried: boolean): Record<string, string | undefined> => ({
    ...(tried ? earnerProblems(e) : {}),
    ...Object.fromEntries(Object.entries(fieldErrors.people).filter(([k]) => k.startsWith(`${prefix}.`)).map(([k, m]) => [k.slice(prefix.length + 1), m])),
  });
  if (formError) {
    hint = (
      <View style={styles.hint}>
        <AppIcon name="xCircle" size={16} color={themeColor.tone.danger.fg} />
        <AppText variant="xs" tone="danger" bold>{formError}</AppText>
      </View>
    );
  }

  // The card names the one thing to do on this part; on the result it says eligible or blocked and what to do.
  let step: { title: string; description: string };
  if (section !== 'result') {
    step = STEP_CARD[section];
  } else if (!resultFresh) {
    step = { title: 'Check eligibility', description: 'The entries changed since the last check. Check again to save the assessment.' };
  } else if (!r.incomeOk) {
    step = {
      title: 'Cannot be a microfinance loan',
      description: `Household income is ${formatINR(r.annualIncome - r.incomeCap)} a year over the ${formatINR(r.incomeCap)} limit. Re-check the entries.`,
    };
  } else if (!eligible) {
    step = {
      title: 'Cannot be a microfinance loan',
      description: failed.map(f => f.message).join(' · ') || 'This household cannot repay a group loan. Re-check the entries.',
    };
  } else {
    step = {
      title: 'Eligible · assessment saved',
      description: `She can take up to ${formatINR(r.eligibleLoan)}. Next fill the loan application.`,
    };
  }

  const name = file.customer.name;
  const appNo = file.application?.applicationNo ?? file.customer.customerNo;
  return (
    <ScreenLayout
      key={section}
      title={section === 'result' ? 'Assessment result' : 'Household Income'}
      subtitle={`Step ${STEP.income} of ${TOTAL_STAGES}${file.application?.repeat ? ` · Cycle ${file.application.cycle ?? 2} · repeat loan` : ''} · ${name} · ${appNo}`}
      stage={stageProps(STEP.income)}
      onBack={stepBack}
      footer={
        <>
          <ActionBar actions={actions} hint={saveError ? <SaveError error={saveError} onClose={clearFormError} /> : hint} next={nextStep} />
          <AddActivitySheet visible={sheet} onClose={() => setSheet(false)} activities={activities} nameOf={nameOf} types={lookups.activityTypes} onAdd={addActivity} />
        </>
      }>
      <NextStepCard title={step.title} description={step.description} />
      <Card>
        <PartStepper parts={coIncome ? PART_LABELS : PART_LABELS.filter(l => l !== 'Co-applicant')} current={index} onPress={i => go(sections[i])} />
      </Card>
      {section === 'activity' ? (
        <ActivitySection
          activities={activities}
          current={current}
          nameOf={nameOf}
          lookups={lookups}
          rules={rules}
          errors={fieldErrors.activities[current.id]}
          canAdd={activities.length < MAX_ACTIVITIES}
          onSelect={setCurrentId}
          onCategory={setCategory}
          onDetail={setDetail}
          onValue={(k, v) => setValue(current.id, k, v)}
          onAdd={() => setSheet(true)}
        />
      ) : null}
      {section === 'activity' ? (
        <MembersSection
          members={members}
          lookups={{ ...lookups, relations }}
          occupations={master?.occupation ?? []}
          max={maxMembers}
          errors={Object.fromEntries(members.map((m, i) => [m.id, personErrors(m, `members.${i}`, attempted)]))}
          otherIncome={otherIncome}
          otherIncomeErrors={fieldErrors.codes}
          onMember={patchMember}
          onAdd={addMember}
          onRemove={id => setMembers(list => list.filter(m => m.id !== id))}
          onOtherIncome={(k, v) => setOtherIncome(o => ({ ...o, [k]: v }))}
        />
      ) : null}
      {section === 'coApplicant' ? (
        <EarnerCard
          title="Co-applicant"
          earner={coApplicant}
          relations={relations}
          occupations={master?.occupation ?? []}
          errors={personErrors(coApplicant, 'coApplicant', attempted && !isBlankEarner(coApplicant))}
          onChange={patch => setCoApplicant(e => ({ ...e, ...patch }))}
          onRemove={isBlankEarner(coApplicant) ? undefined : () => setCoApplicant(BLANK_EARNER)}
        />
      ) : null}
      {section === 'expenses' ? (
        <ExpensesSection activities={activities} nameOf={nameOf} lookups={lookups} errors={fieldErrors} netBusiness={local.netBusiness} onActivityValue={setValue} />
      ) : null}
      {section === 'expenses' ? (
        <HouseholdSection
          household={household}
          lookups={lookups}
          bureau={bureau}
          score={view.bureau?.score ?? undefined}
          checkedOn={view.bureau?.checkedAt ? new Date(view.bureau.checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : undefined}
          bureauName={view.bureau?.bureau}
          notInBureau={notInBureau}
          errors={{ ...fieldErrors.codes, ...(error ? { FOOD: error } : {}) }}
          onHousehold={(k, v) => setHousehold(h => ({ ...h, [k]: v }))}
          onNotInBureau={setNotInBureau}
        />
      ) : null}
      {section === 'result' ? (
        <ResultSection
          r={r}
          bureau={bureau}
          businessLabel={nameOf(activities[0]).toLowerCase()}
          failedRules={resultFresh && !eligible ? failed.map(f => f.message) : undefined}
          products={fresh?.products}
          maxLenders={master?.limits.maxLenders}
          debtCap={master?.limits.debtCap}
        />
      ) : null}
    </ScreenLayout>
  );
};

const initialSnapshot = (i: FormValues) => JSON.stringify([i.activities, i.members, i.coApplicant, i.otherIncome, i.household, i.notInBureau]);

export default IncomeAssessmentScreen;
