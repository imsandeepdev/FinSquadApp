/** Master data helpers: lookups to dropdown options, consents to send, PIN check. */
import type { AppDropdownOption } from '../../../common/components/AppDropdown/types';
import { ConsentGiven } from '../../TypeRequest/onboarding';
import { ConsentText, ConsentType, LookupOption } from '../../TypeRequest/master/masterTypes';

/**
 * Lookup list to AppDropdown options. value is the English label, which is what forms must send;
 * the shown label is Hindi when lang is 'hi' and the lookup has it.
 */
export const toDropdownOptions = (list: (LookupOption | string)[] | undefined, lang: 'en' | 'hi' = 'en'): AppDropdownOption[] =>
  (list ?? []).map(o =>
    typeof o === 'string'
      ? { label: o, value: o }
      : { label: lang === 'hi' && o.labelHi ? o.labelHi : o.label, value: o.label },
  );

/** The consents to send with OTP verify (8) or Aadhaar OTP (9), with the versions from API 6. */
export const consentsToSend = (texts: ConsentText[], only?: ConsentText['type'][]): ConsentGiven[] =>
  texts.filter(t => !only || only.includes(t.type)).map(({ type, version }) => ({ type, version }));

/** API 8 needs all four consents; API 9 needs the Aadhaar e-KYC one. */
export const OTP_VERIFY_CONSENTS: ConsentType[] = ['bureau_pull', 'aadhaar_ekyc', 'terms', 'privacy'];
export const AADHAAR_OTP_CONSENTS: ConsentType[] = ['aadhaar_ekyc'];

/** Consent types still missing from what will be sent. */
export const missingConsents = (given: ConsentGiven[], required: ConsentType[]) =>
  required.filter(type => !given.some(c => c.type === type && !!c.version));

/** Call API 4 only for a full 6-digit PIN. */
export const isFullPincode = (code: string) => /^\d{6}$/.test(code);
