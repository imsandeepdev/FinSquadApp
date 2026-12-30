/**
 * Shared demo "story" for every microfinance screen so numbers agree across screens
 * (spec MICROFINANCE_JLG_SPEC 7.4, with the field-audit fixes applied:
 * Rampur C04 = 4 groups / 20 members, mobile mask "98XXX X4310", Sarai draft renamed Itaunja).
 * Screens add their own const.ts for screen-only data and import people/loans from here.
 */

export const OFFICER = {
  name: 'Simran Kaur',
  role: 'Field Officer',
  empCode: 'EMP0114',
  branch: 'Lucknow Branch',
  branchCode: 'LKO01',
  phoneModel: 'Redmi 13C',
  appVersion: '2.4.0',
  product: { code: 'MF01', name: 'Microfinance (JLG)' },
};
export const BRANCH_MANAGER = { name: 'Rajesh Tiwari', role: 'Branch Manager' };
export const CREDIT_MANAGER = { name: 'Amit Joshi', role: 'Credit Manager' };
export const OPERATIONS_USER = { name: 'Manoj Pandey', role: 'Operations' };
export const CASHIER = { name: 'Neha Gupta', role: 'Branch cashier' };

/** Demo "today" in the repayment flow. */
export const TODAY = { date: 'Tue, 08 Dec 2026', short: '08 Dec 2026' };

export interface Person {
  id: string; // CUS-
  appId?: string; // APP-
  name: string;
  /** Raw mobile; always display with maskMobile(). */
  mobile: string;
  amount?: number;
  group?: string;
  center?: string;
  score?: number;
}

export const PEOPLE: Record<string, Person> = {
  sunita: { id: 'CUS-1063', appId: 'APP-1066', name: 'Sunita Devi', mobile: '9812304310', amount: 30000, group: 'Laxmi JLG-2', center: 'RMP-C04', score: 742 },
  kamla: { id: 'CUS-1064', appId: 'APP-1067', name: 'Kamla Yadav', mobile: '9650312207', amount: 25000, group: 'Laxmi JLG-2', center: 'RMP-C04' },
  rekha: { id: 'CUS-1065', appId: 'APP-1068', name: 'Rekha Bind', mobile: '9415503307', amount: 30000, group: 'Laxmi JLG-2', center: 'RMP-C04' },
  pushpa: { id: 'CUS-1066', appId: 'APP-1069', name: 'Pushpa Maurya', mobile: '9936214455', amount: 20000, group: 'Laxmi JLG-2', center: 'RMP-C04' },
  geeta: { id: 'CUS-1068', appId: 'APP-1070', name: 'Geeta Nishad', mobile: '9795107714', amount: 30000, group: 'Laxmi JLG-2', center: 'RMP-C04', score: 718 },
  savitri: { id: 'CUS-1070', appId: 'APP-1071', name: 'Savitri Verma', mobile: '9918200928', amount: 30000 },
  anita: { id: 'CUS-1071', appId: 'APP-1072', name: 'Anita Kushwaha', mobile: '9452118830', amount: 30000, group: 'Durga JLG-3', center: 'RMP-C04' },
  lalti: { id: 'CUS-1073', appId: 'APP-1074', name: 'Lalti Devi', mobile: '9889045521', amount: 20000, group: 'Durga JLG-3', center: 'RMP-C04' },
  meena: { id: 'CUS-1050', appId: 'APP-1059', name: 'Meena Pal', mobile: '9140672208', amount: 32000, group: 'Durga JLG-3', center: 'RMP-C04' },
  usha: { id: 'CUS-1048', appId: 'APP-1057', name: 'Usha Devi', mobile: '9721553317', group: 'Sita JLG-1', center: 'SRI-C03' },
  ramesh: { id: 'CUS-1063-C', name: 'Ramesh Yadav', mobile: '9794301187' },
};

export interface CenterInfo {
  code: string;
  name: string;
  village: string;
  meeting: string;
  groups: string;
  members: number;
  status: 'Active' | 'Forming' | 'Pending sync';
}
export const CENTERS: CenterInfo[] = [
  { code: 'RMP-C04', name: 'Rampur Center 04', village: 'Rampur', meeting: 'Tue · 10:00 AM · Monthly (2nd Tue)', groups: '4 of 4', members: 20, status: 'Active' },
  { code: 'BTP-C01', name: 'Bhatpur Center 01', village: 'Bhatpur', meeting: 'Tue · 08:30 AM · Monthly (2nd Tue)', groups: '3 of 3', members: 15, status: 'Active' },
  { code: 'KTH-C02', name: 'Kothi Center 02', village: 'Kothi', meeting: 'Wed · 11:00 AM · Monthly (2nd Wed)', groups: '3 of 4', members: 15, status: 'Active' },
  { code: 'SRI-C03', name: 'Sarai Center 03', village: 'Sarai', meeting: 'Tue · 07:30 AM · Monthly (2nd Tue)', groups: '3 of 3', members: 15, status: 'Active' },
  { code: 'Pending', name: 'Itaunja Center 05', village: 'Itaunja', meeting: 'Thu · 11:00 AM · Fortnightly', groups: '0 of 4', members: 0, status: 'Pending sync' },
];

/** The reference loan (spec 7.4): ₹30,000 · 24 months · monthly · 24% reducing. */
export const DEMO_LOAN = {
  product: 'Income Generation',
  amount: 30000,
  tenureMonths: 24,
  frequency: 'Monthly',
  roiPercent: 24,
  emi: 1586,
  lastEmi: 1590,
  instalments: 24,
  totalInterest: 8068,
  totalRepayable: 38068,
  processingFee: 354, // 1% + GST
  gst: 54,
  insurance: 450,
  netDisbursal: 29196,
  apr: 26.9,
  eligibleLoan: 40000,
  maxAffordableEmi: 2125,
  firstDue: 'Tue 08 Dec 2026',
  loanId: 'LS2600812',
};

