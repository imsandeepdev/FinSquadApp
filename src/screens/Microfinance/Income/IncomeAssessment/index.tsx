import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, ActionBarAction, AppIcon, AppText, Card, NextStepCard, PartStepper, ScreenLayout } from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { formatINR } from '../../../../utils/format';
import { isSessionError } from '../../../../reduxSaga/Helper/apiHelper';
import { failedIncomeRules, incomeRefused } from '../../../../reduxSaga/Helper/loanHelper';
import { routeForError } from '../../../../reduxSaga/Helper/onboardingHelper';
import { loanRequests } from '../../../../reduxSaga/Slice/loanSlice';
import { IncomeView } from '../../../../reduxSaga/TypeRequest/loanTypes';
import { CustomerFile } from '../../../../reduxSaga/TypeRequest/onboardingTypes';
import { stageProps, STEP, TOTAL_STAGES } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useLoan } from '../../useStageApi';
import { CATEGORIES, INCOME_CAP, MAX_ACTIVITIES, NEXT_LABEL, PART_LABELS, SCENARIOS, SECTIONS, STEP_CARD } from './const';
import { Activity, Category, DetailKey, Draft, Scenario, Section, Values } from './types';
import { activityTotals, assess, num } from './utils';
import { bureauRows, fromIncomeAssessment, fromServerResult, toIncomeBody } from './api';
import ActivitySection from './ActivitySection';
import AddActivitySheet, { NewActivity } from './AddActivitySheet';
import ExpensesSection from './ExpensesSection';
import HouseholdSection from './HouseholdSection';
import ResultSection from './ResultSection';
import { styles } from './styles';

/**
 * Stage 2 · income assessment: activity -> expenses -> household -> result.
 * Opens with GET /income (17): the saved assessment pre-fills the form (else the `scenario` demo household).
 * "Check eligibility" saves with PUT /income (18); the server's result decides. A refusal still saves (200).
 */
const IncomeAssessmentScreen = () => {
  const navigation = useNavigation<any>();
  const { dispatch, file, loan, call } = useLoan();
  const read = call('fetchIncome');
  const view = loan.income && loan.income.customerId === file?.customer.id ? loan.income : null;

  useEffect(() => {
    if (file) dispatch(loanRequests.fetchIncome());
    // Once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!file) return <FileGate title="Check household income" />;
  if (!view) {
    // 17 answers STEP_OUT_OF_ORDER (screen CREDIT_CHECK) until a credit check passed: offer that screen.
    const fixRoute = routeForError(read.error);
    return (
      <FileGate
        title="Check household income"
        loading={read.loading || !read.error}
        error={read.error}
        errorTitle="Could not load the income assessment"
        onRetry={() => dispatch(loanRequests.fetchIncome())}
        fix={fixRoute ? { label: 'Open that step', onPress: () => navigation.navigate(fixRoute) } : undefined}
      />
    );
  }
  return <IncomeForm file={file} view={view} />;
};

const IncomeForm: React.FC<{ file: CustomerFile; view: IncomeView }> = ({ file, view }) => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const { dispatch, call } = useLoan();
  const onApiError = useApiError();
  const saving = call('saveIncome');

  // A saved assessment pre-fills the form; otherwise the `scenario` demo household.
  const scenario: Scenario = route.params?.scenario ?? 'eligible';
  const seed = SCENARIOS[scenario];
  const initial = useRef(
    view.income
      ? fromIncomeAssessment(view.income)
      : { activities: seed.activities, otherIncome: seed.otherIncome, household: seed.household, notInBureau: seed.notInBureau },
  ).current;
  const bureau = bureauRows(view.bureau);

  const [section, setSection] = useState<Section>('activity');
  const [activities, setActivities] = useState<Activity[]>(initial.activities);
  const [currentId, setCurrentId] = useState(initial.activities[0].id);
  const [otherIncome, setOtherIncome] = useState<Values>(initial.otherIncome);
  const [household, setHousehold] = useState<Values>(initial.household);
  const [notInBureau, setNotInBureau] = useState(initial.notInBureau);
  const [sheet, setSheet] = useState(false);
  const [attempted, setAttempted] = useState(false);
  // A server VALIDATION message (18 `fields`), shown until the entries change.
  const [serverMsg, setServerMsg] = useState<string | undefined>();
  // Edits of a category are kept while the officer flips through the tabs.
  const drafts = useRef<Record<string, Draft>>({});

  // The result shown is the server's for exactly these entries; any edit after it needs a new check.
  const snapshot = JSON.stringify([activities, otherIncome, household, notInBureau]);
  const [savedSnapshot, setSavedSnapshot] = useState(view.income ? snapshot : '');
  const serverResult = file.income?.result ?? view.income?.result ?? null;
  const resultFresh = !!serverResult && snapshot === savedSnapshot;
  const { allowLeave } = useDiscardGuard(snapshot !== (savedSnapshot || initialSnapshot(initial)));

  const current = activities.find(a => a.id === currentId) ?? activities[0];
  const local = assess({ activities, otherIncome, household, bureau, notInBureau, applied: 0 });
  const fresh = resultFresh && serverResult ? serverResult : null;
  const r = fresh ? fromServerResult(fresh, local, activities) : local;
  const eligible = !!fresh?.eligible;
  const index = SECTIONS.indexOf(section);
  // 18 answers APPLICATION_SUBMITTED once the application went to credit: the income is read-only then.
  const submitted = !!file.application && file.application.status !== 'Draft';

  useEffect(() => setServerMsg(undefined), [snapshot]);

  const patch = (id: number, fn: (a: Activity) => Activity) => setActivities(list => list.map(a => (a.id === id ? fn(a) : a)));
  const setValue = (id: number, key: string, value: string) => patch(id, a => ({ ...a, values: { ...a.values, [key]: value } }));
  const setDetail = (key: DetailKey, value: string) => patch(current.id, a => ({ ...a, details: { ...a.details, [key]: value } }));
  const setCategory = (category: Category) => {
    if (category === current.category) return;
    drafts.current[`${current.id}-${current.category}`] = { details: current.details, values: current.values };
    patch(current.id, a => ({ ...a, category, ...(drafts.current[`${a.id}-${category}`] ?? CATEGORIES[category].defaults) }));
  };
  const addActivity = ({ category, ...details }: NewActivity) => {
    const base = CATEGORIES[category].defaults;
    const id = Math.max(...activities.map(a => a.id)) + 1;
    setActivities(list => [...list, { id, category, photo: false, details: { ...base.details, ...details }, values: base.values }]);
    setCurrentId(id);
    setSheet(false);
  };

  const problem = (at: Section = section): string | undefined => {
    if (at === 'activity') {
      for (const a of activities) {
        if (activityTotals(a).gross <= 0) return `Enter the income for ${a.details.type}.`;
        if (!a.photo) return `Take the business photo for ${a.details.type}.`;
      }
    }
    if (at === 'household' && !num(household.food)) return 'Enter the monthly food and groceries cost.';
    return undefined;
  };
  const error = attempted ? problem() : undefined;

  const go = (to: Section) => {
    setAttempted(false);
    setSection(to);
  };

  /** 18: the server checks and saves; the result page shows its answer. */
  const check = () => {
    const bad = SECTIONS.slice(0, 3).find(sec => problem(sec));
    if (bad) {
      go(bad);
      setAttempted(true);
      return;
    }
    dispatch(
      loanRequests.saveIncome(toIncomeBody(activities, otherIncome, household, notInBureau), {
        onSuccess: res => {
          setSavedSnapshot(snapshot);
          go('result');
          if (incomeRefused(res.income)) toast.show('Assessment saved · not eligible', { tone: 'warning' });
        },
        onError: e => {
          if (isSessionError(e)) return;
          // Form error: open the part with the first wrong field (activities.0.lines, otherIncome.X, householdExpenses.FOOD).
          const field = Object.keys(e.fields ?? {})[0];
          if (!field) return onApiError(e);
          const n = /^activities\.(\d+)/.exec(field);
          if (n && activities[Number(n[1])]) setCurrentId(activities[Number(n[1])].id);
          go(field.startsWith('activities') ? 'activity' : field.startsWith('otherIncome') ? 'expenses' : 'household');
          setServerMsg(e.fields![field]);
        },
      }),
    );
  };

  const next = () => {
    if (problem()) setAttempted(true);
    else if (section === 'household') check();
    else go(SECTIONS[index + 1]);
  };
  const stepBack = index > 0 ? () => go(SECTIONS[index - 1]) : undefined;
  useStepBack(stepBack);

  // Eligible: back to the application hub, where the loan application (step 3) is next.
  const proceed = () => {
    allowLeave();
    navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true });
  };
  const recheck: ActionBarAction = { label: 'Re-check entries', onPress: () => go('activity') };
  const failed = fresh ? failedIncomeRules({ result: fresh }) : [];

  let actions: ActionBarAction[];
  let hint: React.ReactNode;
  let nextStep: string | undefined;
  if (section !== 'result') {
    actions = [
      {
        label: section === 'household' ? 'Check eligibility' : NEXT_LABEL[section],
        onPress: next,
        loading: saving.loading,
        disabled: section === 'household' && submitted,
      },
    ];
    nextStep = STEP_CARD[section].leadsTo;
    if (section === 'household' && submitted) hint = 'Application already submitted · the income can no longer change';
  } else if (!resultFresh) {
    actions = [{ label: 'Check eligibility', onPress: check, loading: saving.loading, disabled: submitted }];
    hint = submitted ? 'Application already submitted · the income can no longer change' : 'Entries changed · check again to save';
  } else if (!eligible) {
    actions = [recheck];
    hint = r.incomeOk ? 'Saved · not eligible for a group loan' : 'Over the income limit · ask your Branch Manager about other products';
  } else {
    actions = [{ label: 'Continue to loan application', icon: 'arrowRight', onPress: proceed }];
    hint = `Saved · version ${file.income?.version ?? view.income?.version ?? 1}`;
    nextStep = `Step ${STEP.apply} of ${TOTAL_STAGES} · Loan application`;
  }
  const formError = error ?? serverMsg;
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
      description: `Household income is ${formatINR(r.annualIncome - INCOME_CAP)} a year over the ${formatINR(INCOME_CAP)} limit. Re-check the entries.`,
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
      title={section === 'result' ? 'Assessment result' : 'Check household income'}
      subtitle={`Step ${STEP.income} of ${TOTAL_STAGES} · ${name} · ${appNo}`}
      stage={stageProps(STEP.income)}
      onBack={stepBack}
      footer={
        <>
          <ActionBar actions={actions} hint={hint} next={nextStep} />
          <AddActivitySheet visible={sheet} onClose={() => setSheet(false)} activities={activities} onAdd={addActivity} />
        </>
      }>
      <NextStepCard title={step.title} description={step.description} />
      <Card>
        <PartStepper parts={PART_LABELS} current={index} onPress={i => go(SECTIONS[i])} />
      </Card>
      {section === 'activity' ? (
        <ActivitySection
          activities={activities}
          current={current}
          canAdd={activities.length < MAX_ACTIVITIES}
          onSelect={setCurrentId}
          onCategory={setCategory}
          onDetail={setDetail}
          onValue={(k, v) => setValue(current.id, k, v)}
          onPhoto={() => {
            if (current.photo) toast.show('Photo retaken · geo-tag updated', { tone: 'info' });
            patch(current.id, a => ({ ...a, photo: true }));
          }}
          onAdd={() => setSheet(true)}
        />
      ) : null}
      {section === 'expenses' ? (
        <ExpensesSection
          activities={activities}
          otherIncome={otherIncome}
          netBusiness={r.netBusiness}
          onActivityValue={setValue}
          onOtherIncome={(k, v) => setOtherIncome(o => ({ ...o, [k]: v }))}
        />
      ) : null}
      {section === 'household' ? (
        <HouseholdSection
          household={household}
          bureau={bureau}
          score={view.bureau?.score ?? undefined}
          checkedOn={view.bureau?.checkedAt ? new Date(view.bureau.checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : undefined}
          bureauName={view.bureau?.bureau}
          notInBureau={notInBureau}
          foodError={formError && !num(household.food) ? formError : undefined}
          onHousehold={(k, v) => setHousehold(h => ({ ...h, [k]: v }))}
          onNotInBureau={setNotInBureau}
        />
      ) : null}
      {section === 'result' ? (
        <ResultSection
          r={r}
          bureau={bureau}
          businessLabel={activities[0].details.type.toLowerCase()}
          failedRules={resultFresh && !eligible ? failed.map(f => f.message) : undefined}
          products={fresh?.products}
        />
      ) : null}
    </ScreenLayout>
  );
};

const initialSnapshot = (i: { activities: Activity[]; otherIncome: Values; household: Values; notInBureau: string }) =>
  JSON.stringify([i.activities, i.otherIncome, i.household, i.notInBureau]);

export default IncomeAssessmentScreen;
