import { PEOPLE } from '../mock';

/** Demo "today" for age checks (the repayment flow starts on 08 Dec 2026). */
export const DEMO_TODAY = new Date(2026, 11, 8);

/** Ramesh Yadav: Sunita's husband, the co-applicant and (by default) the nominee. */
export const CO_APPLICANT = {
  name: PEOPLE.ramesh.name,
  relation: 'Husband',
  dob: '05/01/1984', // DD/MM/YYYY like AppDatePicker
  occupation: 'Daily-wage labour',
  mobile: PEOPLE.ramesh.mobile,
  aadhaarLast4: '9034',
  voterId: 'XXX2216',
};

/** Short label in the dropdown, longer value in summaries. */
export const OCCUPATIONS = [
  { label: 'Daily wage', value: 'Daily-wage labour' },
  { label: 'Farming', value: 'Farming' },
  { label: 'Small shop', value: 'Small shop' },
  { label: 'Salaried', value: 'Salaried job' },
  { label: 'Driver', value: 'Driver' },
  { label: 'Other', value: 'Other' },
];
