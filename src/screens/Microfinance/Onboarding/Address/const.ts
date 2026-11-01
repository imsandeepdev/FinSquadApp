import { CUSTOMER } from '../const';

export const STATES = ['Uttar Pradesh', 'Bihar', 'Madhya Pradesh', 'Uttarakhand', 'Rajasthan', 'Delhi'];

export const RESIDENCE = ['Owned', 'Rented', 'Family-owned'].map(v => ({ label: v, value: v }));

/** Prefilled from Aadhaar (the card shows a "From Aadhaar" tag). */
export const DEFAULTS = {
  house: 'Ward 6, House 112',
  village: CUSTOMER.village,
  postOffice: 'Kothi',
  state: 'Uttar Pradesh',
  years: '12',
  residence: 'Owned',
};
