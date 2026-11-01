export type ConsentId = 'bureau' | 'aadhaar' | 'terms' | 'privacy';

export const LANGUAGES = [
  { label: 'English', value: 'en' },
  { label: 'Hindi', value: 'hi' },
];

export interface ConsentDef {
  id: ConsentId;
  title: string;
  version: string;
  text: string;
}

/** Texts are English only: the Hindi versions come from legal (spec M32). */
export const CONSENTS: ConsentDef[] = [
  {
    id: 'bureau',
    title: 'Credit bureau check',
    version: 'bureau-v1',
    text: 'I allow LoanSetu to get my credit report, including microfinance loans, using my Aadhaar reference and Voter ID, only to decide on my loan.',
  },
  {
    id: 'aadhaar',
    title: 'Aadhaar eKYC',
    version: 'aadhaar-ekyc-v1',
    text: 'I allow LoanSetu to check my identity with Aadhaar eKYC. Only the last 4 digits of my Aadhaar and the UIDAI reference are kept.',
  },
  {
    id: 'terms',
    title: 'Terms of use',
    version: 'terms-v1',
    text: 'I have heard how my loan, my repayments and my group responsibility work, and I agree to the terms of use.',
  },
  {
    id: 'privacy',
    title: 'Privacy notice',
    version: 'privacy-v1',
    text: 'I have heard how LoanSetu collects, uses and protects my personal data, and I agree to this privacy notice.',
  },
];
