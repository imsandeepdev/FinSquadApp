// Days, hours and counts of the sample data. Written by hand: the phone's own date words differ from engine to engine.
export const HOUR = 3600000;
const DAY = 864e5;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const two = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD by the phone's clock. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const dayOff = (n: number) => isoDay(new Date(Date.now() + n * DAY));
export const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();
export const clock = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
/** A day and an hour, some days from now. */
export const stamp = (days: number, h: number, m = 0) => {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

export const sum = <T,>(list: T[], of: (x: T) => number) => list.reduce((t, x) => t + of(x), 0);
export const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

const local = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
/** "Yesterday", "Today", "Tomorrow", else "Wed, 6 Jan". */
export function dayWord(iso: string) {
  const near: Record<string, string> = { [dayOff(-1)]: 'Yesterday', [dayOff(0)]: 'Today', [dayOff(1)]: 'Tomorrow' };
  const d = local(iso);
  return near[iso] || `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export const agoWord = (iso: string) => {
  const h = (Date.now() - new Date(iso).getTime()) / HOUR;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min ago` : h < 24 ? `${many(Math.round(h), 'hour')} ago` : `${many(Math.round(h / 24), 'day')} ago`;
};
export const timeOf = (iso: string) => {
  const d = new Date(iso);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};
/** "6 Jan 2027". */
export const dateOf = (iso: string) => {
  const d = local(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export const monthWord = (d = new Date()) => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]} ${d.getFullYear()}`;
