/** LOAN_APPLICATION form: first values from API 19, what stops each part, and the body of API 20. */
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { FieldRules, fieldRules, visibleBody } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { amountProblem, eligibleSchemes, insurancePremium, schemeClosed } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { ApplicationBody, ApplicationView, LoanFrequency, SavedCoApplicant, Scheme, UtilisationBody } from '../../../../reduxSaga/TypeRequest/loan';
import { MOBILE_RE } from '../../Onboarding/const';
import { missingHint } from '../../Onboarding/hooks';
import { CO_APPLICANT_MAX_AGE, CO_APPLICANT_MIN_AGE, NOMINEE_MIN_AGE, OTHER, PURPOSE_NOTE_MIN } from './const';
import { LoanForm, UtilisationValues } from './types';
import { Frequency, ageOn } from './utils';

const toFrequency = (f: LoanFrequency) => f.toLowerCase() as Frequency;
export const toApiFrequency = (f: Frequency) => f.toUpperCase() as LoanFrequency;

/** Once a center is chosen the loan must use the center's frequency. */
export const allowedFrequencies = (scheme: Scheme | undefined, centerFrequency?: LoanFrequency): Frequency[] =>
  (scheme?.frequencies ?? []).filter(f => !centerFrequency || f === centerFrequency).map(toFrequency);

const text = (v: unknown) => (v === null || v === undefined ? '' : String(v));

/**
 * The saved form; for a repeat loan with nothing saved yet the last loan's form (`previous`, amount left empty for the agent to ask);
 * else the first scheme the income allows at its smallest amount.
 */
export const initialForm = (view: ApplicationView, centerFrequency?: LoanFrequency): LoanForm => {
  const saved = view.form ?? view.previous;
  const scheme = view.schemes.find(x => x.id === saved?.productId) ?? eligibleSchemes(view.schemes)[0] ?? view.schemes[0];
  const frequencies = allowedFrequencies(scheme, centerFrequency);
  const use = saved?.utilisation;
  return {
    productId: scheme?.id ?? 0,
    amount: saved?.amount ?? (view.previous ? 0 : scheme?.minAmount ?? 0),
    tenureMonths: saved?.tenureMonths ?? scheme?.tenures[scheme.tenures.length - 1] ?? 0,
    frequency: saved ? toFrequency(saved.frequency) : frequencies[frequencies.length - 1] ?? 'monthly',
    purpose: saved?.purpose ?? scheme?.purposes[0] ?? OTHER,
    purposeNote: saved?.purposeNote ?? '',
    insurance: saved?.insurance ?? true,
    coApplicant: {
      name: saved?.coApplicant?.name ?? '',
      relation: saved?.coApplicant?.relation ?? view.relations[0] ?? '',
      dob: fromApiDate(saved?.coApplicant?.dob),
      // The saved number comes back masked: shown as a hint, the field stays blank (= unchanged).
      mobile: '',
      sharesBorrowerMobile: false,
      occupation: saved?.coApplicant?.occupation ?? '',
    },
    sameNominee: saved?.nominee?.sameAsCoApplicant ?? true,
    nominee: saved?.nominee && !saved.nominee.sameAsCoApplicant
      ? { name: text(saved.nominee.name), relation: text(saved.nominee.relation), dob: fromApiDate(saved.nominee.dob), mobile: '' }
      : { name: '', relation: '', dob: '', mobile: '' },
    utilisation: {
      assetOrActivity: text(use?.assetOrActivity),
      quotationAmount: text(use?.quotationAmount),
      ownContribution: text(use?.ownContribution),
      supplierName: text(use?.supplierName),
      expectedExtraIncome: text(use?.expectedExtraIncome),
    },
  };
};

/** The co-applicant's own saved number (masked), or undefined when she has none of her own. */
export const ownMobile = (saved: SavedCoApplicant | null | undefined) =>
  saved?.mobile && !saved.sharesBorrowerMobile ? saved.mobile : undefined;

const UTILISATION_KEYS: (keyof UtilisationValues)[] = ['assetOrActivity', 'quotationAmount', 'ownContribution', 'supplierName', 'expectedExtraIncome'];

/** What the chosen scheme asks: who is on the loan, whether there is insurance and loan-use details. */
export interface LoanAsks {
  rules: FieldRules;
  /** null: this scheme has no insurance. */
  premium: number | null;
  insured: boolean;
  coShown: boolean;
  /** On the loan: asked for, or optional and started. */
  coGiven: boolean;
  nomineeShown: boolean;
  nomineeNeeded: boolean;
  /** The co-applicant is the nominee (only when there is one). */
  same: boolean;
  nomineeGiven: boolean;
  useShown: boolean;
}

export const loanAsks = (form: LoanForm, scheme: Scheme | undefined): LoanAsks => {
  const rules = fieldRules(scheme?.fields);
  const premium = insurancePremium(scheme, form.amount);
  const insured = premium !== null && form.insurance;
  const coShown = rules.shown('coApplicant');
  const { name, dob, mobile } = form.coApplicant;
  const coGiven = coShown && (rules.needed('coApplicant') || !!(name.trim() || dob || mobile));
  // Insurance needs a nominee whatever the scheme says.
  const nomineeNeeded = rules.needed('nominee') || insured;
  const nomineeShown = rules.shown('nominee') || insured;
  const same = coGiven && form.sameNominee;
  const n = form.nominee;
  return {
    rules, premium, insured, coShown, coGiven, nomineeNeeded, nomineeShown, same,
    nomineeGiven: nomineeShown && (nomineeNeeded || same || !!(n.name.trim() || n.dob || n.relation || n.mobile)),
    useShown: UTILISATION_KEYS.some(k => rules.shown(`utilisation.${k}`)),
  };
};

const mobileProblem = (mobile: string) => (mobile && !MOBILE_RE.test(mobile) ? 'Enter all 10 digits, starting with 6, 7, 8 or 9' : undefined);

/** Problems the agent can see beside the field before saving. */
export const peopleProblems = (form: LoanForm, asks: LoanAsks, today: Date) => {
  const coAge = ageOn(form.coApplicant.dob, today);
  const nomineeAge = ageOn(form.nominee.dob, today);
  const own = !asks.same && asks.nomineeGiven;
  return {
    coDob: asks.coGiven && coAge !== null && (coAge < CO_APPLICANT_MIN_AGE || coAge > CO_APPLICANT_MAX_AGE)
      ? `The co-applicant must be ${CO_APPLICANT_MIN_AGE} to ${CO_APPLICANT_MAX_AGE}` : undefined,
    coMobile: asks.coGiven && asks.rules.shown('coApplicant.mobile') ? mobileProblem(form.coApplicant.mobile) : undefined,
    nomineeDob: own && nomineeAge !== null && nomineeAge < NOMINEE_MIN_AGE ? `The nominee must be ${NOMINEE_MIN_AGE} or older` : undefined,
    nomineeMobile: own && asks.rules.shown('nominee.mobile') ? mobileProblem(form.nominee.mobile) : undefined,
  };
};

/** Why "Next" waits on parts 1-3 (undefined = go on). `savedMobiles`: numbers already on file, so a blank field is fine. */
export const partBlockers = (
  form: LoanForm,
  scheme: Scheme | undefined,
  today: Date,
  saved: { coMobile?: string; nomineeMobile?: string | null } = {},
): (string | undefined)[] => {
  const asks = loanAsks(form, scheme);
  const { rules } = asks;
  const co = form.coApplicant;
  const people = peopleProblems(form, asks, today);
  const need = (key: string, value: string) => (rules.needed(key) ? value : '-');
  const closed = scheme ? schemeClosed(scheme) : null;

  return [
    (closed ? `${scheme!.name}: ${closed}` : undefined) ??
      amountProblem(scheme, form.amount) ??
      (form.purpose === OTHER && form.purposeNote.trim().length < PURPOSE_NOTE_MIN ? `Write the purpose (at least ${PURPOSE_NOTE_MIN} letters)` : undefined),
    missingHint([
      ...(asks.coGiven
        ? ([
            ['Co-applicant name', co.name], ['Co-applicant relationship', co.relation], ['Co-applicant date of birth', co.dob],
            ['Co-applicant mobile', need('coApplicant.mobile', co.mobile || saved.coMobile || '')],
            ['Co-applicant occupation', need('coApplicant.occupation', co.occupation)],
          ] as [string, string][])
        : []),
      ...(asks.nomineeGiven && !asks.same
        ? ([
            ['Nominee name', form.nominee.name], ['Nominee relationship', form.nominee.relation], ['Nominee date of birth', form.nominee.dob],
            ['Nominee mobile', need('nominee.mobile', form.nominee.mobile || saved.nomineeMobile || '')],
          ] as [string, string][])
        : []),
    ]) ?? people.coDob ?? people.coMobile ?? people.nomineeDob ?? people.nomineeMobile,
    missingHint([
      ['Asset / activity', need('utilisation.assetOrActivity', form.utilisation.assetOrActivity)],
      ['Quotation', need('utilisation.quotationAmount', form.utilisation.quotationAmount)],
      ['Own contribution', need('utilisation.ownContribution', form.utilisation.ownContribution)],
      ['Supplier', need('utilisation.supplierName', form.utilisation.supplierName)],
      ['Expected extra income', need('utilisation.expectedExtraIncome', form.utilisation.expectedExtraIncome)],
    ]),
  ];
};

const amountOf = (digits: string) => (digits ? Number(digits) : undefined);

/** API 20 body: only what the scheme shows and the agent filled (no '' and no 0 for a blank number). */
export const applicationBody = (form: LoanForm, scheme: Scheme | undefined): ApplicationBody => {
  const { rules, premium, insured, coGiven, same, nomineeGiven } = loanAsks(form, scheme);
  const { name, relation, dob, mobile, occupation, sharesBorrowerMobile } = form.coApplicant;
  const n = form.nominee;
  const use: UtilisationBody = visibleBody(
    {
      assetOrActivity: form.utilisation.assetOrActivity.trim(),
      quotationAmount: amountOf(form.utilisation.quotationAmount),
      ownContribution: amountOf(form.utilisation.ownContribution),
      supplierName: form.utilisation.supplierName.trim(),
      expectedExtraIncome: amountOf(form.utilisation.expectedExtraIncome),
    },
    rules,
    'utilisation.',
  );
  return {
    productId: form.productId,
    amount: form.amount,
    tenureMonths: form.tenureMonths,
    frequency: toApiFrequency(form.frequency),
    purpose: form.purpose,
    ...(form.purpose === OTHER ? { purposeNote: form.purposeNote.trim() } : {}),
    ...(premium !== null ? { insurance: insured } : {}),
    ...(coGiven
      ? {
          coApplicant: {
            name: name.trim(), relation, dob,
            ...visibleBody({ mobile, occupation }, rules, 'coApplicant.'),
            ...(sharesBorrowerMobile && !mobile ? { sharesBorrowerMobile: true } : {}),
          },
        }
      : {}),
    ...(nomineeGiven
      ? {
          nominee: same
            ? { sameAsCoApplicant: true }
            : { sameAsCoApplicant: false, name: n.name.trim(), relation: n.relation, dob: n.dob, ...visibleBody({ mobile: n.mobile }, rules, 'nominee.') },
        }
      : {}),
    ...(Object.keys(use).length ? { utilisation: use } : {}),
  };
};

/** Which part a server field error belongs to (VALIDATION `fields`, flat keys). */
export const partOfField = (field: string) => (/^(coApplicant|nominee)/.test(field) ? 1 : /^(utilisation|insurance)/.test(field) ? 2 : 0);
