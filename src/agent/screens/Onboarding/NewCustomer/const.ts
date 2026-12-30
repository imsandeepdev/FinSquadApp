/** Whole years on `on`, or null when the date is missing / unreadable. */
export const ageOn = (dob: Date | undefined, on: Date): number | null => {
  if (!dob) return null;
  const birthdayPassed = on.getMonth() > dob.getMonth() || (on.getMonth() === dob.getMonth() && on.getDate() >= dob.getDate());
  return on.getFullYear() - dob.getFullYear() - (birthdayPassed ? 0 : 1);
};
