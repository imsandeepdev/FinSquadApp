import { RegisterWaiting } from '../../../reduxSaga/TypeRequest/auth/authTypes';

export type Step = 'ids' | 'password' | 'otp' | 'waiting';

export interface RegisterParams {
  /** 'forgot' = a forgotten password on the approved phone (84 to 86). */
  mode?: 'register' | 'forgot';
  /** Typed on Login already. */
  staffId?: string;
  /** Open on the waiting screen: a request of this phone is with the Branch Manager. */
  waiting?: RegisterWaiting;
  /** Shown above the first step (a rejected request). */
  notice?: string;
}

export const STEP_TITLE: Record<Step, string> = {
  ids: 'Step 1 of 3 · Your IDs',
  password: 'Step 2 of 3 · Password',
  otp: 'Step 3 of 3 · OTP',
  waiting: 'Sent for approval',
};

/** The doc: ask API 82 every 20 seconds on the waiting screen. */
export const POLL_MS = 20000;

/** The three numbered steps of the header; the waiting screen has its own header. */
export const STEPS: Step[] = ['ids', 'password', 'otp'];
export const STEP_NAMES = ['Your IDs', 'Password', 'OTP'];
export const HEAD: Record<Step, { title: string; sub: string }> = {
  ids: { title: 'Register this phone', sub: 'HR gave you a Staff ID and a Branch ID.' },
  password: { title: 'Choose a password', sub: 'You log in with it on this phone.' },
  otp: { title: 'Enter the OTP', sub: 'Sent to the mobile HR has.' },
  waiting: { title: 'Waiting for your Branch Manager', sub: '' },
};
