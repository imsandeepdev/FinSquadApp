import { ApplicationView, Scheme } from '../../../../reduxSaga/TypeRequest/loan';
import { allowedFrequencies, applicationBody, initialForm, loanAsks, partBlockers, partOfField } from './form';
import { LoanForm } from './types';

const TODAY = new Date(2026, 11, 20);
const scheme = (fields: Scheme['fields'] = {}, over: Partial<Scheme> = {}): Scheme => ({
  id: 1, code: 'MF_INCOME_GEN', name: 'Income Generation', minAmount: 10000, amountStep: 1000, eligibleAmount: 37000, tenures: [12, 24], frequencies: ['WEEKLY', 'MONTHLY'],
  purposes: ['Tailoring'], interestRate: 24, insurancePercent: null, insuranceAmount: null, startsOn: null, documents: [],
  fields: { 'nominee.mobile': 'hidden', 'coApplicant.mobile': 'optional', 'coApplicant.occupation': 'optional', 'utilisation.ownContribution': 'optional', 'utilisation.supplierName': 'optional', 'utilisation.expectedExtraIncome': 'hidden', ...fields },
  ...over,
});
const view = (s: Scheme, form: ApplicationView['form'] = null): ApplicationView => ({
  customerId: 1, application: { id: 1, applicationNo: 'APP-1', status: 'Draft' }, incomeEligible: true, eligibleLoanAmount: 37000, maxAffordableInstalment: 3000,
  loanCycle: 1, schemes: [s], relations: ['HUSBAND', 'SON'], form, problems: [], quote: null,
});
const filled = (s: Scheme, patch: Partial<LoanForm> = {}): LoanForm => {
  const f = initialForm(view(s));
  return {
    ...f,
    coApplicant: { ...f.coApplicant, name: 'Ramesh Yadav', dob: '01/01/1985' },
    utilisation: { ...f.utilisation, assetOrActivity: 'Buffalo', quotationAmount: '60000' },
    ...patch,
  };
};

describe('loan application form', () => {
  test('a new form starts at the scheme minimum; blank optional values and 0 for a blank number are never sent', () => {
    const s = scheme();
    const f = filled(s);
    expect([f.amount, f.tenureMonths, f.frequency]).toEqual([10000, 24, 'monthly']);
    expect(partBlockers(f, s, TODAY)).toEqual([undefined, undefined, undefined]);
    expect(applicationBody(f, s)).toEqual({
      productId: 1, amount: 10000, tenureMonths: 24, frequency: 'MONTHLY', purpose: 'Tailoring',
      coApplicant: { name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '01/01/1985' },
      nominee: { sameAsCoApplicant: true },
      utilisation: { assetOrActivity: 'Buffalo', quotationAmount: 60000 },
    });
  });

  test('the saved form comes back: ISO dates as DD/MM/YYYY, the masked mobile only as a hint', () => {
    const s = scheme();
    const f = initialForm(view(s, {
      productId: 1, amount: 20000, tenureMonths: 12, frequency: 'WEEKLY', purpose: 'Other', purposeNote: 'Sewing machine',
      coApplicant: { name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '1985-01-01', mobile: 'XXXXXX0784', sharesBorrowerMobile: false, occupation: 'DAIRY' },
      nominee: { sameAsCoApplicant: false, name: 'Rahul', relation: 'SON', dob: '2004-03-14', mobile: null },
      utilisation: { assetOrActivity: 'Machine', quotationAmount: 25000, ownContribution: null, supplierName: null, expectedExtraIncome: null },
    }));
    const body = applicationBody(f, s);
    expect(body.coApplicant).toEqual({ name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '01/01/1985', occupation: 'DAIRY' });
    expect(body.nominee).toEqual({ sameAsCoApplicant: false, name: 'Rahul', relation: 'SON', dob: '14/03/2004' });
    expect(body.purposeNote).toBe('Sewing machine');
    expect(applicationBody({ ...f, coApplicant: { ...f.coApplicant, sharesBorrowerMobile: true } }, s).coApplicant).toEqual(expect.objectContaining({ sharesBorrowerMobile: true }));
  });

  test('a scheme without co-applicant: the nominee is entered by hand; with insurance one is always needed', () => {
    const s = scheme({ coApplicant: 'hidden', nominee: 'hidden' }, { insuranceAmount: 500 });
    const off = filled(s, { insurance: false });
    expect(loanAsks(off, s).nomineeShown).toBe(false);
    expect(applicationBody(off, s)).toEqual(expect.not.objectContaining({ coApplicant: expect.anything(), nominee: expect.anything() }));
    const on = { ...off, insurance: true };
    expect(loanAsks(on, s)).toEqual(expect.objectContaining({ premium: 500, same: false, nomineeNeeded: true }));
    expect(partBlockers(on, s, TODAY)[1]).toBe('Still needed: Nominee name, Nominee relationship, Nominee date of birth');
    expect(partBlockers({ ...on, nominee: { name: 'Rahul', relation: 'SON', dob: '14/03/2012', mobile: '' } }, s, TODAY)[1]).toBe('The nominee must be 18 or older');
  });

  test('an optional co-applicant may stay blank, but once started it must be complete', () => {
    const s = scheme({ coApplicant: 'optional', nominee: 'optional' });
    const blank = initialForm(view(s));
    expect(partBlockers(blank, s, TODAY)[1]).toBeUndefined();
    expect(applicationBody(blank, s).coApplicant).toBeUndefined();
    expect(partBlockers({ ...blank, coApplicant: { ...blank.coApplicant, name: 'Ramesh' } }, s, TODAY)[1]).toBe('Still needed: Co-applicant date of birth');
  });

  test('a required mobile accepts the one on file; a closed scheme and an age outside 18-70 block', () => {
    const s = scheme({ 'coApplicant.mobile': 'required' });
    expect(partBlockers(filled(s), s, TODAY)[1]).toBe('Still needed: Co-applicant mobile');
    expect(partBlockers(filled(s), s, TODAY, { coMobile: 'XXXXXX0784' })[1]).toBeUndefined();
    const old = filled(s);
    expect(partBlockers({ ...old, coApplicant: { ...old.coApplicant, dob: '01/01/1950', mobile: '9812304311' } }, s, TODAY)[1]).toBe('The co-applicant must be 18 to 70');
    const later = scheme({}, { startsOn: '2027-01-05' });
    expect(partBlockers(filled(later), later, TODAY)[0]).toBe('Income Generation: Starts 05/01/2027');
  });

  test('all loan-use fields hidden: no utilisation in the body', () => {
    const s = scheme({ 'utilisation.assetOrActivity': 'hidden', 'utilisation.quotationAmount': 'hidden', 'utilisation.ownContribution': 'hidden', 'utilisation.supplierName': 'hidden' });
    const f = filled(s);
    expect(loanAsks(f, s).useShown).toBe(false);
    expect(applicationBody(f, s).utilisation).toBeUndefined();
  });

  test('the center’s frequency is the only one once a center is chosen; field errors open their part', () => {
    expect(allowedFrequencies(scheme())).toEqual(['weekly', 'monthly']);
    expect(allowedFrequencies(scheme(), 'WEEKLY')).toEqual(['weekly']);
    expect(['tenureMonths', 'coApplicant.dob', 'nominee.name', 'utilisation.quotationAmount', 'insurance'].map(partOfField)).toEqual([0, 1, 1, 2, 2]);
  });

  test('a repeat loan with nothing saved starts from the last loan (`previous`) with the amount left empty', () => {
    const s = scheme();
    const previous = {
      productId: 1, amount: null, tenureMonths: 12, frequency: 'WEEKLY' as const, purpose: 'Tailoring', insurance: false,
      coApplicant: { name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '1985-01-01', mobile: 'XXXXXX4895' }, nominee: { sameAsCoApplicant: true }, utilisation: null,
    };
    const f = initialForm({ ...view(s), previous });
    expect([f.amount, f.tenureMonths, f.frequency, f.coApplicant.name, f.coApplicant.dob, f.coApplicant.mobile]).toEqual([0, 12, 'weekly', 'Ramesh Yadav', '01/01/1985', '']);
    // Saved once: the saved form wins.
    expect(initialForm({ ...view(s, { ...previous, amount: 20000, nominee: null }), previous: null }).amount).toBe(20000);
  });
});
