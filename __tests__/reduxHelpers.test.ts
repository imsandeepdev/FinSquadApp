/** Unit tests for the API layer's helpers, the income form mapper and the loan slice's stale-data rules. */
import { MFI_ROUTES as R } from '../src/utils/const';
import { apiDateToDate, errorFromResponse, fromApiDate, toApiDate } from '../src/reduxSaga/Helper/apiHelper';
import { memberProblems, openChecks, waitingOnBranchManager } from '../src/reduxSaga/Helper/groupHelper';
import {
  allLoanConsents, amountProblem, confirmationBlockers, eligibleSchemes, failedIncomeRules, incomeRefused, missingLoanConsents, padSignature,
} from '../src/reduxSaga/Helper/loanHelper';
import { creditCheckDone, creditCheckFailed, pinProblem, routeForError, routeForScreen } from '../src/reduxSaga/Helper/onboardingHelper';
import loan, { loanActions } from '../src/reduxSaga/Slice/loanSlice';
import { onboardingActions } from '../src/reduxSaga/Slice/onboardingSlice';
import { fromIncomeAssessment, toIncomeBody } from '../src/screens/Microfinance/Income/IncomeAssessment/api';
import { SCENARIOS } from '../src/screens/Microfinance/Income/IncomeAssessment/const';
import * as fake from './helpers/fakeApi';

const scheme = { id: 1, code: 'MF_INCOME_GEN', name: 'Income Generation', minAmount: 10000, amountStep: 1000, eligibleAmount: 37000, tenures: [12], frequencies: ['WEEKLY'], purposes: [], interestRate: 24, insurancePercent: 1.5, utilisationRequired: true } as any;

describe('apiHelper', () => {
  test('dates convert between the pickers (DD/MM/YYYY) and the API (YYYY-MM-DD)', () => {
    expect(toApiDate('20/12/2026')).toBe('2026-12-20');
    expect(toApiDate('20/12')).toBe('');
    expect(fromApiDate('2026-12-20')).toBe('20/12/2026');
    expect(fromApiDate('2026-12-20T00:00:00Z')).toBe('20/12/2026');
    expect(fromApiDate(null)).toBe('');
    expect(apiDateToDate('2026-12-20')!.getDate()).toBe(20);
  });

  test('an error body keeps code, fields, screen and details', () => {
    const e = errorFromResponse(400, { error: 'Not ready', code: 'SUBMIT_BLOCKED', screen: 'GROUP', details: { errors: [{ stage: 'group', screen: 'GROUP', message: 'x' }] } });
    expect(e).toEqual(expect.objectContaining({ status: 400, code: 'SUBMIT_BLOCKED', message: 'Not ready', screen: 'GROUP' }));
    expect(confirmationBlockers(e)).toHaveLength(1);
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

  test('income refusal and its rules', () => {
    const result = { eligible: false, failedRules: [{ code: 'NO_SURPLUS', message: 'Nothing left' }] } as any;
    expect(incomeRefused({ result })).toBe(true);
    expect(failedIncomeRules({ result })).toEqual([{ code: 'NO_SURPLUS', message: 'Nothing left' }]);
    expect(incomeRefused(null)).toBe(false);
  });

  test('pad signatures: thumb carries the witness code; no image = sign again', () => {
    expect(padSignature({ mode: 'sign', image: 'data:image/png;base64,AA' })).toEqual({ image: 'data:image/png;base64,AA', mode: 'SIGN' });
    expect(padSignature({ mode: 'thumb', witness: 'Group leader', image: 'x' })).toEqual({ image: 'x', mode: 'THUMB', witness: 'GROUP_LEADER' });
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
});

describe('income form <-> API 17 / 18', () => {
  test('the form sends lookup codes, periods and per-year working days; a saved assessment comes back', () => {
    const trading = SCENARIOS.incomeOverCap;
    const body = toIncomeBody(trading.activities, trading.otherIncome, trading.household, '500');
    expect(body.activities[0]).toEqual(expect.objectContaining({ category: 'Trading', activityType: 'KIRANA', placeOfBusiness: 'SHOP' }));
    expect(body.activities[0].lines[0]).toEqual({ item: 'SALES', amount: 6500, period: 'DAY', timesPerYear: 312, marginPct: 15 });
    // rent + electricity share SHOP_RENT and are added up
    expect(body.activities[0].lines.find(l => l.item === 'SHOP_RENT')!.amount).toBe(6200);
    expect(body.otherIncome).toEqual({ SPOUSE_EARNINGS: 8000, RENTAL_OTHER: 3000 });
    expect(body.declaredOtherEmi).toBe(500);

    const back = fromIncomeAssessment({ version: 1, ...body, otherIncome: body.otherIncome!, declaredOtherEmi: 500, result: {} as any } as any);
    expect(back.activities[0].category).toBe('trading');
    expect(back.activities[0].values).toEqual(expect.objectContaining({ dailySales: '6500', workingDays: '26', margin: '15' }));
    expect(back.otherIncome).toEqual(expect.objectContaining({ spouse: '8000', rental: '3000' }));
    expect(back.notInBureau).toBe('500');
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
    expect(loan(s, loanActions.applicationSaved({ customerId: 1, form: {} as any, quote: null, flags: [] })).confirmationOtp).toBeNull();
    const other = loan(s, onboardingActions.fileLoaded({ customer: { id: 2 } } as any));
    expect(other.confirmation).toBeNull();
    expect(other.customerId).toBe(2);
  });
});
