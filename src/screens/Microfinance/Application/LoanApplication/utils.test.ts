import { ageOn, amountOptions, buildQuote, dueDates, formatDay, monthlyOf } from './utils';

// The numbers on the mockups (134-142): ₹30,000 · 24 months · 24 % reducing.
describe('loan quote', () => {
  test.each([
    ['monthly', 24, 1586, 1590, 8068],
    ['fortnightly', 52, 729, 731, 7910],
    ['weekly', 104, 364, 346, 7838],
  ] as const)('%s', (frequency, count, emi, last, interest) => {
    const q = buildQuote(30000, 24, frequency);
    expect([q.count, q.emi, q.last, q.interest, q.total]).toEqual([count, emi, last, interest, 30000 + interest]);
    expect(q.rows[count - 1].balance).toBe(0);
  });

  test('monthly schedule rows match the schedule sheet', () => {
    const { rows } = buildQuote(30000, 24, 'monthly');
    expect(rows[0]).toEqual({ n: 1, amount: 1586, principal: 986, interest: 600, balance: 29014 });
    expect(rows[22]).toEqual({ n: 23, amount: 1586, principal: 1524, interest: 62, balance: 1559 });
    expect(rows[23]).toEqual({ n: 24, amount: 1590, principal: 1559, interest: 31, balance: 0 });
  });

  test("the scheme's own rate, and the monthly figure of an instalment", () => {
    expect(buildQuote(20000, 24, 'weekly', 24).emi).toBe(243); // API 20 sample
    expect(monthlyOf(243, 'weekly')).toBe(1053);
    expect(buildQuote(12000, 12, 'monthly', 0)).toEqual(expect.objectContaining({ emi: 1000, interest: 0 }));
  });
});

describe('dates', () => {
  test('2nd Tuesdays from 08 Dec 2026', () => {
    const d = dueDates(new Date(2026, 11, 8), 'monthly', 24).map(x => formatDay(x));
    expect([d[0], d[1], d[10], d[23]]).toEqual(['08 Dec 26', '12 Jan 27', '12 Oct 27', '14 Nov 28']);
  });

  test('age on the demo day', () => {
    const today = new Date(2026, 11, 8);
    expect([ageOn('05/01/1984', today), ageOn('14/03/2012', today)]).toEqual([42, 14]);
  });
});

describe('amount options', () => {
  test('every step from min to max, those above the limit say so', () => {
    const o = amountOptions(10000, 50000, 1000, 40000);
    expect([o.length, o[0], o[30], o[31], o[40]]).toEqual([
      41,
      { value: '10000', label: '₹10,000' },
      { value: '40000', label: '₹40,000' },
      { value: '41000', label: '₹41,000 · above limit' },
      { value: '50000', label: '₹50,000 · above limit' },
    ]);
  });
});
