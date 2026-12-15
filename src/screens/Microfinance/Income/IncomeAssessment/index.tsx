import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, ActionBarAction, AppIcon, AppText, Card, NextStepCard, PartStepper, ScreenLayout } from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useStepBack } from '../../../../utils/hooks/useStepBack';
import { formatINR } from '../../../../utils/format';
import { stageProps, STEP, TOTAL_STAGES } from '../../const';
import { DEMO_LOAN } from '../../mock';
import { CATEGORIES, INCOME_CAP, MAX_ACTIVITIES, NEXT_LABEL, PART_LABELS, SCENARIOS, SECTIONS, STEP_CARD } from './const';
import { Activity, Category, DetailKey, Draft, Scenario, Section, Values } from './types';
import { activityTotals, assess, num } from './utils';
import ActivitySection from './ActivitySection';
import AddActivitySheet, { NewActivity } from './AddActivitySheet';
import ExpensesSection from './ExpensesSection';
import HouseholdSection from './HouseholdSection';
import ResultSection from './ResultSection';
import { styles } from './styles';

/** Stage 5 · income assessment (S88): activity -> expenses -> household -> result, all on one screen. */
const IncomeAssessmentScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();

  // `scenario` picks the demo household; the two blocked results open straight on the result.
  const scenario: Scenario = route.params?.scenario ?? 'eligible';
  const seed = SCENARIOS[scenario];
  const applied = seed.person.amount ?? DEMO_LOAN.amount;

  const [section, setSection] = useState<Section>(scenario === 'eligible' ? 'activity' : 'result');
  const [activities, setActivities] = useState<Activity[]>(seed.activities);
  const [currentId, setCurrentId] = useState(seed.activities[0].id);
  const [otherIncome, setOtherIncome] = useState<Values>(seed.otherIncome);
  const [household, setHousehold] = useState<Values>(seed.household);
  const [notInBureau, setNotInBureau] = useState(seed.notInBureau);
  const [sheet, setSheet] = useState(false);
  const [attempted, setAttempted] = useState(false);
  // Edits of a category are kept while the officer flips through the tabs.
  const drafts = useRef<Record<string, Draft>>({});

  // Dirty = any activity, income, expense or bureau entry differs from the starting household.
  const snapshot = JSON.stringify([activities, otherIncome, household, notInBureau]);
  const initialSnapshot = useRef(snapshot).current;
  const { allowLeave } = useDiscardGuard(snapshot !== initialSnapshot);

  const current = activities.find(a => a.id === currentId) ?? activities[0];
  const r = assess({ activities, otherIncome, household, bureau: seed.bureau, notInBureau, applied });
  const index = SECTIONS.indexOf(section);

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

  const problem = (): string | undefined => {
    if (section === 'activity') {
      for (const a of activities) {
        if (activityTotals(a).gross <= 0) return `Enter the income for ${a.details.type}.`;
        if (!a.photo) return `Take the business photo for ${a.details.type}.`;
      }
    }
    if (section === 'household' && !num(household.food)) return 'Enter the monthly food and groceries cost.';
    return undefined;
  };
  const error = attempted ? problem() : undefined;

  const go = (to: Section) => {
    setAttempted(false);
    setSection(to);
  };
  const next = () => {
    if (problem()) setAttempted(true);
    else go(SECTIONS[index + 1]);
  };
  const stepBack = index > 0 ? () => go(SECTIONS[index - 1]) : undefined;
  useStepBack(stepBack);

  // Income comes right after onboarding: the loan application (step 3) is next, on the hub.
  const save = () => {
    allowLeave();
    navigation.navigate(MFI_ROUTES.APPLICATION_HUB, { progress: 'apply' }, { pop: true, merge: true });
  };
  const recheck: ActionBarAction = { label: 'Re-check entries', onPress: () => go('activity') };
  let actions: ActionBarAction[];
  let hint: React.ReactNode;
  let nextStep: string | undefined;
  if (section !== 'result') {
    actions = [{ label: NEXT_LABEL[section], onPress: next }];
    nextStep = STEP_CARD[section].leadsTo;
  } else if (!r.incomeOk) {
    // Nothing can be saved above the income cap: the only step left is to re-check the entries.
    actions = [recheck];
    hint = 'Over the income limit · ask your Branch Manager about other products';
  } else if (!r.obligationOk || !r.withinEligible) {
    actions = r.eligibleLoan > 0
      ? [recheck, { label: `Lower to ${formatINR(r.eligibleLoan)}`, onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION) }]
      : [recheck];
    nextStep = r.eligibleLoan > 0 ? 'Loan application · lower the amount' : undefined;
  } else {
    actions = [{ label: 'Save assessment', onPress: save }];
    hint = 'Works offline · result rechecked on sync';
    nextStep = 'Loan confirmation · KFS';
  }
  if (error) {
    hint = (
      <View style={styles.hint}>
        <AppIcon name="xCircle" size={16} color={themeColor.tone.danger.fg} />
        <AppText variant="xs" tone="danger" bold>{error}</AppText>
      </View>
    );
  }

  // The card names the one thing to do on this part; on the result it says eligible or blocked and what to do.
  let step: { title: string; description: string };
  if (section !== 'result') {
    step = STEP_CARD[section];
  } else if (!r.incomeOk) {
    step = {
      title: 'Cannot be a microfinance loan',
      description: `Household income is ${formatINR(r.annualIncome - INCOME_CAP)} a year over the ${formatINR(INCOME_CAP)} limit. Re-check the entries.`,
    };
  } else if (!r.obligationOk || !r.withinEligible) {
    step = r.eligibleLoan > 0
      ? { title: 'Lower the amount', description: `The instalment is too high for this household. She can take up to ${formatINR(r.eligibleLoan)}.` }
      : { title: 'Cannot be a microfinance loan', description: 'Her existing loans already take too much of the income. Re-check the entries.' };
  } else {
    step = {
      title: 'Eligible · save the assessment',
      description: `She can take up to ${formatINR(r.eligibleLoan)}. Next she confirms the loan terms (Key Fact Statement, KFS).`,
    };
  }

  const { person } = seed;
  return (
    <ScreenLayout
      key={section}
      title={section === 'result' ? 'Assessment result' : 'Check household income'}
      subtitle={`Step ${STEP.income} of ${TOTAL_STAGES} · ${person.name} · ${person.appId}`}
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
          bureau={seed.bureau}
          score={person.score}
          notInBureau={notInBureau}
          foodError={error && !num(household.food) ? error : undefined}
          onHousehold={(k, v) => setHousehold(h => ({ ...h, [k]: v }))}
          onNotInBureau={setNotInBureau}
        />
      ) : null}
      {section === 'result' ? (
        <ResultSection r={r} applied={applied} bureau={seed.bureau} businessLabel={activities[0].details.type.toLowerCase()} />
      ) : null}
    </ScreenLayout>
  );
};

export default IncomeAssessmentScreen;
