export type Phase = 'kfs' | 'consent' | 'otp';
export const PHASES: Phase[] = ['kfs', 'consent', 'otp'];
export const PART_LABELS = ['Read terms', 'Consents', 'OTP & sign'];

export const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
