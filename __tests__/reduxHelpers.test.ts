/** Unit tests for the API layer's helpers, the income form mapper and the loan slice's stale-data rules. */
import { MFI_ROUTES as R } from '../src/utils/const';
import { apiDateToDate, errorFromResponse, errorList, fromApiDate, isSessionError, toApiDate } from '../src/reduxSaga/Helper/common/apiHelper';
import { documentLine, fileProblem, formatsLine, missingDocuments } from '../src/reduxSaga/Helper/common/documentHelper';
import { fieldRules, visibleBody } from '../src/reduxSaga/Helper/common/fieldHelper';
import { frequencyFixed, meetingLine, memberProblems, openChecks, waitingOnBranchManager } from '../src/reduxSaga/Helper/group/groupHelper';
import {
  allLoanConsents, amountProblem, eligibleSchemes, failedIncomeRules, incomeRefused, insurancePremium, missingLoanConsents, padSignature, relationLabel, schemeClosed,
} from '../src/reduxSaga/Helper/loan/loanHelper';
import { creditCheckDone, creditCheckFailed, nextTarget, pinProblem, routeForError, routeForScreen } from '../src/reduxSaga/Helper/onboarding/onboardingHelper';
import loan, { loanActions } from '../src/reduxSaga/Slice/loan/loanSlice';
import { onboardingActions } from '../src/reduxSaga/Slice/onboarding/onboardingSlice';
import { blankForm, earnerProblems, fromIncomeAssessment, incomeFieldErrors, linesOf, toIncomeBody } from '../src/screens/Microfinance/Income/IncomeAssessment/api';
import { INCOME_LOOKUPS, SCENARIOS } from '../src/screens/Microfinance/Income/IncomeAssessment/const';
import { activityTotals, assess } from '../src/screens/Microfinance/Income/IncomeAssessment/utils';
import * as fake from './helpers/fakeApi';

const scheme = { id: 1, code: 'MF_INCOME_GEN', name: 'Income Generation', minAmount: 10000, amountStep: 1000, eligibleAmount: 37000, tenures: [12], frequencies: ['WEEKLY'], purposes: [], interestRate: 24, insurancePercent: 1.5, insuranceAmount: null, startsOn: null, fields: {}, documents: [] } as any;

describe('apiHelper', () => {
  test('dates convert between the pickers (DD/MM/YYYY) and the API (YYYY-MM-DD)', () => {
    expect(toApiDate('20/12/2026')).toBe('2026-12-20');
    expect(toApiDate('20/12')).toBe('');
    expect(fromApiDate('2026-12-20')).toBe('20/12/2026');
    expect(fromApiDate('2026-12-20T00:00:00Z')).toBe('20/12/2026');
    expect(fromApiDate(null)).toBe('');
    expect(apiDateToDate('2026-12-20')!.getDate()).toBe(20);
  });

  test('an error body keeps code, fields and screen; lists sit at the top level (or in details)', () => {
    const e = errorFromResponse(400, { error: 'Not ready', code: 'SUBMIT_BLOCKED', screen: 'GROUP', errors: [{ stage: 'group', screen: 'GROUP', message: 'x' }] });
    expect(e).toEqual(expect.objectContaining({ status: 400, code: 'SUBMIT_BLOCKED', message: 'Not ready', screen: 'GROUP' }));
    expect(errorList(e, 'errors')).toHaveLength(1);
    expect(errorList(e, 'members')).toEqual([]);
    expect(isSessionError(errorFromResponse(403, { code: 'DEVICE_SESSION_REQUIRED', error: 'x' }))).toBe(true);
  });
});

describe('onboardingHelper', () => {
  test('server screens map to app routes, with the aliases', () => {
    expect(routeForScreen('INCOME_ASSESSMENT')).toBe(R.INCOME_ASSESSMENT);
    expect(routeForScreen('CENTER')).toBe(R.CENTERS);
    expect(routeForScreen('GROUP')).toBe(R.APPLICATION_HUB);
    expect(routeForScreen('LOAN_CONFIRMATION')).toBe(R.KFS);
    expect(routeForScreen('SOMETHING_NEW')).toBe(R.CUSTOMER_ONBOARDING);
  });

  test('errors that name a step send the agent there', () => {
    expect(routeForError({ status: 400, code: 'STEP_OUT_OF_ORDER', message: '', screen: 'OTHER_KYC' })).toBe(R.OTHER_KYC);
    expect(routeForError({ status: 409, code: 'BUREAU_STALE', message: '' })).toBe(R.CREDIT_CHECK);
    expect(routeForError({ status: 400, code: 'CONSENT_EXPIRED', message: '' })).toBe(R.CONSENT);
    expect(routeForError({ status: 409, code: 'AADHAAR_MISMATCH', message: '' })).toBe(R.NEW_CUSTOMER);
    expect(routeForError({ status: 400, code: 'VALIDATION', message: '' })).toBeNull();
  });

  test('a stored failed bureau call is not a result', () => {
    const done = fake.fileOf(fake.seedCustomer('checked'));
    expect(creditCheckDone(done)).toBe(true);
    const failed = { ...done, creditCheck: { status: 'Failed', message: 'down' } as any };
    expect(creditCheckDone(failed)).toBe(false);
    expect(creditCheckFailed(failed)).toBe(false);
  });

  test('a PIN can be saved only when served (and serviceable)', () => {
    expect(pinProblem({ servedByBranch: true, message: 'ok' })).toBeNull();
    expect(pinProblem({ servedByBranch: false, message: 'Other branch' })).toBe('Other branch');
    expect(pinProblem({ servedByBranch: true, serviceable: false, notServiceableReason: 'Flood zone', message: 'ok' })).toBe('Flood zone');
  });
});

describe('loanHelper', () => {
  test('amounts: minimum, steps and the eligible limit', () => {
    expect(amountProblem(scheme, 30000)).toBeNull();
    expect(amountProblem(scheme, 9000)).toMatch(/At least/);
    expect(amountProblem(scheme, 38000)).toMatch(/At most/);
    expect(amountProblem(scheme, 30500)).toMatch(/steps/);
    expect(amountProblem(null, 30000)).toBe('Choose a scheme.');
    expect(eligibleSchemes([scheme, { ...scheme, id: 2, eligibleAmount: 0 }]).map(s => s.id)).toEqual([1]);
  });

  test('why a scheme is closed, its premium (share, fixed or none) and relation codes as words', () => {
    expect([schemeClosed(scheme), schemeClosed({ ...scheme, eligibleAmount: 0 }), schemeClosed({ ...scheme, startsOn: '2027-01-05' })]).toEqual([null, 'Not eligible', 'Starts 05/01/2027']);
    expect([insurancePremium(scheme, 20000), insurancePremium({ ...scheme, insuranceAmount: 500 }, 20000), insurancePremium({ ...scheme, insurancePercent: null }, 20000)]).toEqual([300, 500, null]);
    expect([relationLabel('FATHER_IN_LAW'), relationLabel(null)]).toEqual(['Father in law', '']);
  });

  test('income refusal and its rules', () => {
    const result = { eligible: false, failedRules: [{ code: 'NO_SURPLUS', message: 'Nothing left' }] } as any;
    expect(incomeRefused({ result })).toBe(true);
    expect(failedIncomeRules({ result })).toEqual([{ code: 'NO_SURPLUS', message: 'Nothing left' }]);
    expect(incomeRefused(null)).toBe(false);
  });

  test('pad signatures: the witness of a thumb is always the field officer (28 Dec 2026); no image = sign again', () => {
    expect(padSignature({ mode: 'sign', image: 'data:image/png;base64,AA' })).toEqual({ image: 'data:image/png;base64,AA', mode: 'SIGN' });
    expect(padSignature({ mode: 'thumb', image: 'x' })).toEqual({ image: 'x', mode: 'THUMB', witness: 'FIELD_OFFICER' });
    expect(padSignature({ mode: 'sign' })).toBeNull();
  });

  test('confirmation consents: the versions of 36 must all be given', () => {
    const required = fake.LOAN_CONSENTS;
    expect(missingLoanConsents(allLoanConsents(required), required)).toEqual([]);
    expect(missingLoanConsents([{ type: 'kfs_explained', version: 'old' }], required)).toHaveLength(3);
  });
});

describe('groupHelper', () => {
  test('31 refusals per customer, open checks failed first, waiting on the Branch Manager', () => {
    expect(memberProblems({ status: 400, code: 'MEMBER_NOT_READY', message: '', details: { members: [{ customerId: 7, code: 'MEMBER_NOT_READY' }] } })).toEqual([{ customerId: 7, code: 'MEMBER_NOT_READY' }]);
    const g = {
      checks: [{ key: 'size_roles', status: 'pending' }, { key: 'relatives', status: 'passed' }, { key: 'distance', status: 'failed' }],
      nextAction: { key: 'wait_grt', waitingOn: 'branch_manager' },
    } as any;
    expect(openChecks(g).map(c => c.key)).toEqual(['distance', 'size_roles']);
    expect(waitingOnBranchManager(g)).toBe(true);
  });

  test('the meeting line is built from the rule, and the frequency is fixed once training started', () => {
    expect(meetingLine({ meetingDay: 3, meetingTime: '10:00', meetingFrequency: 'WEEKLY' })).toBe('Wednesday · 10:00 · Weekly');
    expect(meetingLine({ meetingDay: 2, meetingTime: '11:30', meetingFrequency: 'MONTHLY', weekOfMonth: 2 })).toBe('2nd Tuesday · 11:30 · Monthly');
    expect([frequencyFixed({ groups: [{ status: 'Forming' }] } as any), frequencyFixed({ groups: [{ status: 'CGT' }] } as any), frequencyFixed({ activeGroupCount: 1 } as any)]).toEqual([false, true, true]);
  });
});

describe('income form <-> API 17 / 18', () => {
  test('the form sends lookup codes, periods and per-year working days; a saved assessment comes back', () => {
    const trading = SCENARIOS.incomeOverCap;
    const body = toIncomeBody({ ...trading, notInBureau: '500' }, fieldRules({}));
    expect(body.activities[0]).toEqual(expect.objectContaining({ category: 'Trading', activityType: 'KIRANA', placeOfBusiness: 'SHOP' }));
    expect(body.activities[0].lines[0]).toEqual({ item: 'SALES', amount: 6500, period: 'DAY', timesPerYear: 312, marginPct: 15 });
    // rent + electricity share SHOP_RENT and are added up
    expect(body.activities[0].lines.find(l => l.item === 'SHOP_RENT')!.amount).toBe(6200);
    // The husband is the co-applicant now, not a line of other income.
    expect(body.otherIncome).toEqual({ RENTAL_OTHER: 3000 });
    expect(body.coApplicant).toEqual({ name: 'Husband', relation: 'SPOUSE', incomeType: 'BUSINESS', occupation: 'FARMING', monthlyIncome: 8000 });
    expect(body).not.toHaveProperty('members');
    expect(body.declaredOtherEmi).toBe(500);

    const back = fromIncomeAssessment({ version: 1, ...body, otherIncome: body.otherIncome!, declaredOtherEmi: 500, result: {} as any } as any, INCOME_LOOKUPS);
    expect(back.activities[0].category).toBe('trading');
    expect(back.activities[0].values).toEqual(expect.objectContaining({ dailySales: '6500', workingDays: '26', margin: '15' }));
    expect(back.otherIncome).toEqual({ RENTAL_OTHER: '3000' });
    expect(back.coApplicant).toEqual(trading.coApplicant);
    expect(back.notInBureau).toBe('500');
    expect(activityTotals(back.activities[0]).net).toBe(activityTotals(trading.activities[0]).net);
  });

  test('blank and hidden details are left out; a code with no line of its own is drawn, sent and comes back', () => {
    const a = { id: 1, category: 'agriculture' as const, details: { type: 'BEES', seasonality: 'STEADY', place: 'FIELD', years: '', workers: '', months: '', employer: '', job: '' }, values: { milk: '9000', 'in:HONEY': '1200' } };
    const lookups = { ...INCOME_LOOKUPS, businessIncome: [{ code: 'HONEY', label: 'Honey sale', labelHi: null }] };
    const body = toIncomeBody({ ...blankForm(), activities: [a], household: { FOOD: '5000', HEALTH: '' } }, fieldRules({ seasonality: 'hidden', workers: 'optional' }));
    expect(body).toEqual({
      activities: [{
        category: 'Agriculture', activityType: 'BEES', placeOfBusiness: 'FIELD',
        lines: [{ item: 'MILK_LIVESTOCK', amount: 9000, period: 'MONTH' }, { item: 'HONEY', amount: 1200, period: 'MONTH' }],
      }],
      otherIncome: {}, householdExpenses: { FOOD: 5000 }, declaredOtherEmi: 0,
    });
    expect(linesOf(a, lookups).income.map(l => l.label)).toContain('Honey sale');
    expect(activityTotals(a).gross).toBe(10200);
    expect(fromIncomeAssessment({ ...body, version: 1, declaredOtherEmi: 0, result: {} } as any, lookups).activities[0].values).toEqual(a.values);
  });

  test('a seasonal line saved for 2 crops keeps its yearly amount; another period becomes a monthly line', () => {
    const saved = { version: 1, activities: [{ category: 'Agriculture', activityType: 'CROP', lines: [
      { item: 'KHARIF_SALE', amount: 12000, period: 'SEASON', timesPerYear: 2 }, { item: 'MILK_LIVESTOCK', amount: 100, period: 'DAY', timesPerYear: 360, monthly: 3000 },
    ] }], otherIncome: {}, householdExpenses: { FOOD: 1 }, declaredOtherEmi: 0, result: {} } as any;
    expect(fromIncomeAssessment(saved, INCOME_LOOKUPS).activities[0].values).toEqual({ kharif: '24000', 'in:MILK_LIVESTOCK': '3000' });
  });

  test('server field errors land on the line, detail or code they name', () => {
    const t = SCENARIOS.incomeOverCap;
    const body = toIncomeBody({ ...t, notInBureau: '' }, fieldRules({}));
    const shopRent = body.activities[0].lines.findIndex(l => l.item === 'SHOP_RENT');
    const errors = incomeFieldErrors(
      { 'activities.0.lines.0.amount': 'a', [`activities.0.lines.${shopRent}.amount`]: 'b', 'activities.0.placeOfBusiness': 'c', 'householdExpenses.FOOD': 'd', 'activities.0.lines': 'e' },
      body, t.activities,
    );
    expect(errors).toEqual({ activities: { 1: { dailySales: 'a', rent: 'b', place: 'c' } }, codes: { FOOD: 'd' }, people: {} });
  });

  test('a salary sends employer, job and one SALARY line, no activity type; it comes back the same', () => {
    const job = { id: 1, category: 'salary' as const, details: { ...blankForm().activities[0].details, employer: ' Rampur School ', job: 'Cook', years: '3' }, values: { salary: '6000' } };
    const body = toIncomeBody({ ...blankForm(), activities: [job], household: { FOOD: '4000' } }, fieldRules({}));
    expect(body.activities[0]).toEqual({ category: 'Salary', employerName: 'Rampur School', jobTitle: 'Cook', yearsInActivity: 3, lines: [{ item: 'SALARY', amount: 6000 }] });
    expect(activityTotals(job)).toEqual({ gross: 6000, expenses: 0, net: 6000 });
    // The server's copy: activityType SALARIED_JOB, the line with period MONTH and timesPerYear 12.
    const saved = { version: 1, activities: [{ ...body.activities[0], activityType: 'SALARIED_JOB', lines: [{ item: 'SALARY', amount: 6000, period: 'MONTH', timesPerYear: 12, monthly: 6000 }] }], otherIncome: {}, householdExpenses: {}, declaredOtherEmi: 0, result: {} } as any;
    const back = fromIncomeAssessment(saved, INCOME_LOOKUPS).activities[0];
    expect(back).toEqual(expect.objectContaining({ category: 'salary', values: { salary: '6000' } }));
    expect(back.details).toEqual(expect.objectContaining({ employer: 'Rampur School', job: 'Cook', type: '' }));
  });

  test('earners: a son or daughter says married or not, only husband or wife and unmarried children count, and field errors keep their key', () => {
    const son = { id: 1, name: 'Amit Yadav', relation: 'SON', unmarried: '' as const, incomeType: 'SALARY' as const, occupation: 'DAILY_WAGE', monthlyIncome: '4000' };
    expect(earnerProblems(son)).toEqual({ unmarried: 'Say if married or unmarried' });
    const body = toIncomeBody({ ...blankForm(), members: [{ ...son, unmarried: 'no' }, { ...son, id: 2, name: 'Ram Yadav', relation: 'FATHER' }] }, fieldRules({}));
    expect(body.members).toEqual([
      { name: 'Amit Yadav', relation: 'SON', unmarried: false, incomeType: 'SALARY', occupation: 'DAILY_WAGE', monthlyIncome: 4000 },
      { name: 'Ram Yadav', relation: 'FATHER', incomeType: 'SALARY', occupation: 'DAILY_WAGE', monthlyIncome: 4000 },
    ]);
    expect(body).not.toHaveProperty('coApplicant');

    const income = (members: any[], coApplicant: any = blankForm().coApplicant) =>
      assess({ ...blankForm(), members, coApplicant, relations: INCOME_LOOKUPS.relations, bureau: [], applied: 0 }).householdIncome;
    expect(income([{ ...son, unmarried: 'yes' }])).toBe(4000);
    expect(income([{ ...son, unmarried: 'no' }])).toBe(0); // married: recorded only
    expect(income([{ ...son, relation: 'FATHER' }])).toBe(0);
    expect(income([], { ...son, relation: 'SPOUSE' })).toBe(4000);

    expect(incomeFieldErrors({ 'members.1.unmarried': 'x', 'coApplicant.name': 'y' }, body, []).people).toEqual({ 'members.1.unmarried': 'x', 'coApplicant.name': 'y' });
  });
});

describe('fieldHelper · levels from the panel', () => {
  const rules = fieldRules({ mother: 'optional', pan: 'hidden', 'utilisation.supplierName': 'optional' });
  test('a key the server does not list is required; hidden is not drawn', () => {
    expect([rules.needed('name'), rules.needed('mother'), rules.shown('mother'), rules.shown('pan'), rules.needed('pan')]).toEqual([true, false, true, false, false]);
    expect(rules.label('mother')).toEqual({ required: false, optional: true });
  });
  test('blank and hidden values leave the body; 0 stays', () => {
    expect(visibleBody({ mother: ' ', pan: 'ABCDE1234F', years: undefined, earning: 0 }, rules)).toEqual({ earning: 0 });
    expect(visibleBody({ supplierName: 'Ram Dairy' }, rules, 'utilisation.')).toEqual({ supplierName: 'Ram Dairy' });
  });
});

describe('documentHelper', () => {
  const d = (over: object) => ({ type: 'PAN', name: 'PAN Card', required: true, status: 'missing', formats: ['JPEG', 'PNG'], maxSizeMb: 5, ...over } as any);
  test('rejected and expired ones are still missing; each status has its line', () => {
    expect(missingDocuments([d({}), d({ status: 'rejected' }), d({ status: 'expired' }), d({ status: 'uploaded' }), d({ status: 'accepted' }), d({ required: false })])).toHaveLength(3);
    expect(documentLine(d({ status: 'rejected', reason: 'Blurred' }))).toBe('Blurred');
    expect(formatsLine(d({}))).toBe('JPEG or PNG · up to 5 MB');
  });
  test('a wrong format or a big file is stopped before the upload', () => {
    expect(fileProblem({ type: 'application/pdf' }, d({}))).toMatch(/must be JPEG or PNG/);
    expect(fileProblem({ type: 'image/jpeg', fileSize: 6 * 1024 * 1024 }, d({}))).toMatch(/up to 5 MB/);
    expect(fileProblem({ type: 'image/jpeg', fileSize: 1024 }, d({}))).toBeNull();
  });
});

describe('where the file leads (nextTarget)', () => {
  const file = (over: object) => ({ customer: { id: 7 }, nextAction: null, application: null, decision: null, group: null, center: null, ...over } as any);
  const next = (screen: string) => ({ nextAction: { screen } });
  test('center, group and confirmation carry their ids; sent back and decided open the status', () => {
    expect(nextTarget(file(next('CENTER')))).toEqual({ route: R.CENTERS, params: { pick: true } });
    expect(nextTarget(file({ ...next('GROUP'), center: { id: 3 } }))).toEqual({ route: R.CENTER_DETAIL, params: { centerId: 3 } });
    expect(nextTarget(file({ ...next('GROUP'), center: { id: 3 }, group: { id: 9 } }))).toEqual({ route: R.GROUP, params: { groupId: 9 } });
    expect(nextTarget(file(next('LOAN_CONFIRMATION'))).route).toBe(R.KFS);
    expect(nextTarget(file({ ...next('LOAN_CONFIRMATION'), decision: { outcome: 'SENT_BACK' } })).route).toBe(R.APPLICATION_STATUS);
    expect(nextTarget(file({ ...next('LOAN_CONFIRMATION'), decision: { outcome: 'SANCTIONED', revisedKfsRequired: true } })).route).toBe(R.KFS);
    expect(nextTarget(file({ application: { status: 'Submitted' } })).route).toBe(R.APPLICATION_STATUS);
    expect(nextTarget(file({}))).toEqual({ route: R.CUSTOMER_ONBOARDING, params: { customerId: 7 } });
    expect(nextTarget(file(next('SOMETHING_NEW'))).route).toBe(R.CUSTOMER_ONBOARDING);
  });
});

describe('loan slice · stale data', () => {
  const view = (sha: string) => ({ customerId: 1, kfs: { sha256: sha }, ready: true, errors: [], consents: [] } as any);
  test('changed terms drop the OTP; another customer drops everything', () => {
    let s = loan(undefined, loanActions.confirmationLoaded({ view: view('a'), language: 'en' }));
    s = loan(s, loanActions.confirmationOtpSent({ sentTo: 'X', expiresInSeconds: 300, resendAfterSec: 30 }));
    expect(s.otpSha).toBe('a');
    expect(loan(s, loanActions.confirmationLoaded({ view: view('a'), language: 'en' })).confirmationOtp).not.toBeNull();
    expect(loan(s, loanActions.confirmationLoaded({ view: view('b'), language: 'en' })).confirmationOtp).toBeNull();
    expect(loan(s, loanActions.applicationSaved({ customerId: 1, quote: null, flags: [] })).confirmationOtp).toBeNull();
    const other = loan(s, onboardingActions.fileLoaded({ customer: { id: 2 } } as any));
    expect(other.confirmation).toBeNull();
    expect(other.customerId).toBe(2);
  });
});

describe('errorFields: which input a refused save is about', () => {
  const { errorFields, existingCustomerId } = require('../src/reduxSaga/Helper/onboarding/onboardingHelper');
  const err = (code: string, message: string, extra: object = {}) => ({ status: 409, code, message, ...extra });
  const MISMATCH = 'you already have lead #6 for this customer with a different mobile or PAN — open it and correct it there';
  test('the server’s own fields win', () => {
    expect(errorFields(err('VALIDATION', 'x', { fields: { dob: 'Select the date of birth' } }), { pan: 'A' })).toEqual({ dob: 'Select the date of birth' });
  });
  test('by code: the Voter ID; a duplicate lead only when one of mobile / PAN was sent', () => {
    expect(errorFields(err('DUPLICATE_VOTER_ID', 'Belongs to another customer'), { voterId: 'ABC1111111', pan: 'P' })).toEqual({ voterId: 'Belongs to another customer' });
    expect(errorFields(err('DUPLICATE_LEAD', 'With another agent'), { mobile: '9', pan: '' })).toEqual({ mobile: 'With another agent' });
    expect(errorFields(err('DUPLICATE_LEAD', 'With another agent'), { pan: 'P' })).toEqual({ pan: 'With another agent' });
    expect(errorFields(err('DUPLICATE_LEAD', 'With another agent'), { mobile: '9', pan: 'P' })).toEqual({});
  });
  test('never by the words of the message: "a different mobile or PAN" blames no input', () => {
    expect(errorFields(err('IDENTITY_MISMATCH', MISMATCH), { mobile: '9812378788', pan: 'AGVPY4903D' })).toEqual({});
    expect(errorFields(err('LEAD_BLOCKED', 'Negative list: mobile'), { mobile: '9', pan: 'P' })).toEqual({});
    expect(errorFields(null, {})).toEqual({});
  });
  test('the file an IDENTITY_MISMATCH points at: the body’s id, else the number in the sentence', () => {
    expect(existingCustomerId(err('IDENTITY_MISMATCH', MISMATCH))).toBe(6);
    expect(existingCustomerId(err('IDENTITY_MISMATCH', MISMATCH, { data: { customerId: 9 } }))).toBe(9);
    expect(existingCustomerId(err('IDENTITY_MISMATCH', 'Already yours'))).toBeNull();
    expect(existingCustomerId(err('DUPLICATE_LEAD', 'lead #6'))).toBeNull();
  });
});

describe('footer layout', () => {
  test('two short actions share a line; long labels, three actions and an outlined side action stack', () => {
    const { defaultLayout } = require('../src/components/ActionBar');
    const a = (label: string, variant?: string) => ({ label, variant, onPress: () => undefined });
    expect(defaultLayout([a('Change consent'), a('Verify OTP')])).toBe('row');
    expect(defaultLayout([a('Refresh'), a('Get ready for the payout')])).toBe('row');
    expect(defaultLayout([a('Back to customers'), a('Start a new application')])).toBe('stack');
    expect(defaultLayout([a('Register this phone', 'secondary'), a('Log in')])).toBe('stack');
    expect(defaultLayout([a('Pay off loan'), a('Collect payment'), a('Deposit cash')])).toBe('stack');
    expect(defaultLayout([a('Save')])).toBe('stack');
  });
});

describe('pages opened on the phone', () => {
  test('distance on the phone, and a group that does not say how it trains is REQUIRED', () => {
    const { metresApart } = require('../src/utils/location');
    const { cgtMode } = require('../src/reduxSaga/Helper/group/groupHelper');
    expect(metresApart({ latitude: 26.7, longitude: 80.9 }, { latitude: 26.7, longitude: 80.9 })).toBe(0);
    // 0.01° of latitude is about 1.1 km
    expect(metresApart({ latitude: 26.7, longitude: 80.9 }, { latitude: 26.71, longitude: 80.9 })).toBeGreaterThan(1100);
    expect(metresApart({ latitude: 26.7, longitude: 80.9 }, { latitude: 26.71, longitude: 80.9 })).toBeLessThan(1120);
    expect(cgtMode({ cgt: {} })).toBe('REQUIRED');
    expect(cgtMode({ cgt: { mode: 'HIDDEN' } })).toBe('HIDDEN');
    expect(cgtMode(null)).toBe('REQUIRED');
  });
});
