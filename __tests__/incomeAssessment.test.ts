import { SCENARIOS } from '../src/screens/Microfinance/Income/IncomeAssessment/const';
import { activityTotals, assess } from '../src/screens/Microfinance/Income/IncomeAssessment/utils';
import { Scenario } from '../src/screens/Microfinance/Income/IncomeAssessment/types';

const run = (s: Scenario) => {
  const seed = SCENARIOS[s];
  return assess({ ...seed, applied: seed.person.amount ?? 30000 });
};

describe('income assessment demo numbers (mockups 156-165)', () => {
  test('activity nets: farm, tailoring, kirana', () => {
    const net = (a: any) => activityTotals(a).net;
    expect(net(SCENARIOS.eligible.activities[0])).toBe(4650);
    expect(net(SCENARIOS.obligationOverCap.activities[0])).toBe(6800);
    expect(net(SCENARIOS.incomeOverCap.activities[0])).toBe(16000);
  });

  test('163: eligible', () => {
    const r = run('eligible');
    expect(r).toMatchObject({ householdIncome: 14650, householdExpenses: 9200, existingEmi: 1200, surplus: 4250, annualIncome: 175800, maxEmi: 2125, eligibleLoan: 40000, newEmi: 1586, lenders: 2, mfiDebt: 44000, incomeOk: true, obligationOk: true, guardrailsOk: true });
    expect(r.obligationPct.toFixed(1)).toBe('19.0');
  });

  test('164: income over the cap', () => {
    const r = run('incomeOverCap');
    expect(r).toMatchObject({ householdIncome: 27000, annualIncome: 324000, incomeOk: false });
  });

  test('165: obligation over the cap, lower to 18,000', () => {
    const r = run('obligationOverCap');
    expect(r).toMatchObject({ householdIncome: 9800, existingEmi: 3900, newEmi: 1586, eligibleLoan: 18000, eligibleEmi: 952, lenders: 3, obligationOk: false });
    expect(r.obligationPct.toFixed(1)).toBe('56.0');
    expect(r.eligibleObligationPct.toFixed(1)).toBe('49.5');
  });
});
