import { CGT_SESSIONS } from '../const';
import { SetupFacts } from '../GroupSetupSteps/const';

export const STEPS = [
  { label: 'CGT 1 · 27 Oct', done: true },
  { label: 'CGT 2 · 28 Oct', done: true },
  { label: 'CGT 3 · 29 Oct', done: true },
  { label: 'GRT', done: false },
];

export const READY_CHECKS = [
  'CGT 3 of 3 done · all present',
  'Pledge signed by all 5',
  'KYC + credit check for every member',
];

/** The same three conditions for a group made on the phone, from its real state (members verified, pledge, training). */
export const readyChecks = (f: SetupFacts) => [
  { label: `${f.verified} of ${f.size} members verified`, ok: f.verified >= f.size },
  { label: `Pledge signed by ${f.signed} of ${f.size}`, ok: f.signed >= f.size },
  { label: `CGT ${f.cgtDone} of ${CGT_SESSIONS} done`, ok: f.cgtDone >= CGT_SESSIONS },
];

export const WINDOW_HINT = 'Within 15 days of CGT 3 · by 13 Nov';

export const PROPOSED = { date: '03/11/2026', time: '11:00 AM', note: 'All five can come after the 10:00 Rampur meeting.' };
