import { AGE_POLICY } from '../const';

/** Whole years on `on`, or null when the date is missing / unreadable. */
export const ageOn = (dob: Date | undefined, on: Date): number | null => {
  if (!dob) return null;
  const birthdayPassed = on.getMonth() > dob.getMonth() || (on.getMonth() === dob.getMonth() && on.getDate() >= dob.getDate());
  return on.getFullYear() - dob.getFullYear() - (birthdayPassed ? 0 : 1);
};

export const isAgeEligible = (age: number | null) => age !== null && age >= AGE_POLICY.min && age <= AGE_POLICY.max;
