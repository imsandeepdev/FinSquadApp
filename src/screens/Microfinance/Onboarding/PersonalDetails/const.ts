import { PEOPLE } from '../../mock';
import { CUSTOMER } from '../const';

export const MARITAL = ['Married', 'Unmarried', 'Widowed', 'Separated'];
export const EDUCATION = ['Illiterate', 'Up to 8th', '10th pass', '12th pass', 'Graduate', 'Postgraduate'];
export const OCCUPATIONS = ['Dairy', 'Farming', 'Tailoring', 'Small shop', 'Daily wage', 'Homemaker', 'Other'];

/** Whose name is recorded as "Husband name" (audit 3.14: editable Husband / Father). */
export const RELATIONS = [
  { label: 'Husband', value: 'Husband' },
  { label: 'Father', value: 'Father' },
];

export const HOUSEHOLD_MAX = 20;

export const DEFAULTS = {
  gender: CUSTOMER.gender,
  marital: 'Married',
  relation: 'Husband',
  relativeName: PEOPLE.ramesh.name,
  mother: 'Shanti Devi',
  education: 'Up to 8th',
  occupation: 'Dairy',
  household: 5,
  earning: 2,
};
