/**
 * Clarity checks for stages 1-4 (onboarding, application, center, group): every stage screen opens with one
 * NextStepCard that says what to do now (or who we wait for), has one primary button, the long forms advance part by
 * part, and the card changes as the user works. One launch() per test; every test unmounts.
 */
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import { ActionBar, AppButton, NextStepCard, PartStepper } from '../src/components';
import QuoteBar from '../src/screens/Microfinance/Application/LoanApplication/QuoteBar';
import { MFI_ROUTES as R } from '../src/utils/const';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); });
const textOf = (n: ReactTestInstance | string): string => (typeof n === 'string' ? n : n.children.map(c => textOf(c as any)).join(''));

const cards = (app: App) => app.tree.root.findAllByType(NextStepCard);
const cardText = (app: App) => textOf(cards(app).pop()!);
const stepper = (app: App) => app.tree.root.findAllByType(PartStepper).pop()!;
const primaries = (node: ReactTestInstance) => node.findAllByType(AppButton).filter(b => b.props.variant === 'primary');

/** The header back chevron, like a finger on it. */
const headerBack = (app: App) =>
  act(() => {
    let node = app.tree.root.findAll(n => n.props.name === 'chevLeft').pop()!;
    while (typeof node.props.onPress !== 'function') node = node.parent!;
    node.props.onPress({ nativeEvent: {} });
  });

const toReview = async (app: App) => {
  for (const part of ['People', 'Loan use', 'Review']) await app.press(`Next: ${part}`);
};

type Label = 'Do this now' | 'Waiting' | 'All set';

const SCREENS: [string, string, object | undefined, Label][] = [
  ['Customer onboarding', R.CUSTOMER_ONBOARDING, undefined, 'Do this now'],
  ['Hub · apply', R.APPLICATION_HUB, undefined, 'Do this now'],
  ['Hub · later', R.APPLICATION_HUB, { progress: 'later' }, 'Do this now'],
  ['Hub · ready', R.APPLICATION_HUB, { progress: 'ready' }, 'Do this now'],
  ['Loan application', R.LOAN_APPLICATION, undefined, 'Do this now'],
  ['Loan application · repeat', R.LOAN_APPLICATION, { repeat: true }, 'Do this now'],
  ['Center detail', R.CENTER_DETAIL, undefined, 'Do this now'],
  ['Center detail · pending sync', R.CENTER_DETAIL, { code: 'Pending' }, 'Waiting'],
  ['Group', R.GROUP, undefined, 'Do this now'],
  ['Group · Durga', R.GROUP, { group: 'durga' }, 'Do this now'],
  ['Group · GRT requested', R.GROUP, { grt: 'requested' }, 'Waiting'],
  ['Group · GRT passed', R.GROUP, { grt: 'passed' }, 'Do this now'],
  ['Group pledge', R.GROUP_PLEDGE, undefined, 'Do this now'],
  ['Group pledge · complete', R.GROUP_PLEDGE, { pledge: 'done' }, 'All set'],
  ['CGT session', R.CGT_SESSION, undefined, 'Do this now'],
  ['GRT request', R.GRT_REQUEST, undefined, 'Do this now'],
  ['GRT requests', R.GRT_REQUESTS, undefined, 'Do this now'],
  ['GRT conduct', R.GRT_CONDUCT, undefined, 'Do this now'],
  ['GRT conduct · not passed', R.GRT_CONDUCT, { scenario: 'fail', result: true }, 'Waiting'],
];

describe.each(SCREENS)('clarity · %s', (_name, route, params, label) => {
  test('opens with one NextStepCard, one primary button and no console errors', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const app = await launch(route, params);
    await app.wait(2000); // skeletons

    expect(cards(app)).toHaveLength(1);
    expect(cardText(app).startsWith(label)).toBe(true);

    // The loan application keeps its dark quote bar (parts 1-3) instead of an ActionBar; both have exactly one primary.
    const bars = app.tree.root.findAllByType(route === R.LOAN_APPLICATION ? QuoteBar : ActionBar);
    expect(bars).toHaveLength(1);
    expect(primaries(bars[0])).toHaveLength(1);

    await app.unmount();
    expect(errors.mock.calls.map(c => String(c[0]).slice(0, 200))).toEqual([]);
    errors.mockRestore();
  });
});

describe('loan application · four guided parts', () => {
  test('Scheme -> People -> Loan use -> Review, each Next names the next part and the card follows', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    expect(stepper(app).props.parts).toEqual(['Scheme', 'People', 'Loan use', 'Review']);
    expect(stepper(app).props.current).toBe(0);
    expect(cardText(app)).toContain('Choose the scheme and amount');
    expect(app.see('Loan amount')).toBe(true);

    await app.press('Next: People');
    expect(stepper(app).props.current).toBe(1);
    expect(cardText(app)).toContain('Add the co-applicant and nominee');
    expect(app.see('Loan amount')).toBe(false); // one part visible at a time
    expect(app.see('Co-applicant')).toBe(true);

    await app.press('Next: Loan use');
    expect(stepper(app).props.current).toBe(2);
    expect(cardText(app)).toContain('Say how the loan will be used');
    expect(app.see('Credit-life insurance')).toBe(true);

    await app.press('Next: Review');
    expect(stepper(app).props.current).toBe(3);
    expect(cardText(app)).toContain('Check everything, then save');
    expect(app.see('View repayment schedule')).toBe(true);
    expect(app.see('The customer confirms these terms in stage 6.')).toBe(true);
    expect(app.see('Next: ')).toBe(false); // the quote bar is gone on the review part
    await app.unmount();
  });

  test('Back (link, header chevron and finished parts) steps within the parts before it leaves the screen', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await toReview(app);
    await app.press('Back', { exact: true });
    expect(stepper(app).props.current).toBe(2);
    await headerBack(app);
    expect(stepper(app).props.current).toBe(1);
    await act(() => stepper(app).props.onPress(0)); // a finished part is tappable
    expect(stepper(app).props.current).toBe(0);
    app.expectRoute(R.LOAN_APPLICATION);
    expect(app.see('Back')).toBe(false); // no Back link on the first part
    await app.unmount();
  });

  test('Next is gated on the part being valid and says why', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await app.press('Next: People');
    await app.press('Next: Loan use');
    const quotation = app.tree.root.findAll(n => typeof n.type === 'string' && typeof n.props.onChangeText === 'function' && n.props.value === '45,000');
    await act(() => quotation.pop()!.props.onChangeText(''));
    expect(app.see('Still needed: Quotation')).toBe(true);
    await expect(app.press('Next: Review')).rejects.toThrow(/disabled/);
    expect(stepper(app).props.current).toBe(2);
    await app.unmount();
  });

  test('an amount above the eligible limit gates Next on the first part and says so in the hint', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await app.press('₹30,000');
    await app.type('Search...', '45');
    await app.press('₹45,000 · above limit');
    expect(app.tree.root.findByType(QuoteBar).props.blocker).toBe('Your eligible limit is ₹40,000. Lower the amount to continue.');
    await expect(app.press('Next: People')).rejects.toThrow(/disabled/);
    expect(stepper(app).props.current).toBe(0);
    await app.unmount();
  });

  test('repeat loan shows the cycle in the header', async () => {
    const app = await launch(R.LOAN_APPLICATION, { repeat: true });
    expect(app.see('Cycle 2 · repeat loan')).toBe(true);
    await app.unmount();
  });

  test('opened from the sent-back Fix loop, Save & continue returns to Application status', async () => {
    const app = await launch(R.APPLICATION_STATUS, { scenario: 'sentBack' });
    await app.press('Fix', { exact: true });
    app.expectRoute(R.LOAN_APPLICATION);
    await toReview(app);
    expect(app.see('Application status')).toBe(true); // the NEXT strip says where Save & continue leads
    await app.press('Save & continue');
    app.expectRoute(R.APPLICATION_STATUS);
    await app.unmount();
  });
});

describe('application hub · mission control', () => {
  test('hero sentence, four phases, D collapsed until tapped', async () => {
    const app = await launch(R.APPLICATION_HUB);
    expect(app.see('You are on step 2 of 10. Your part: steps 1–6. Credit, operations and finance handle 7–10.')).toBe(true);
    for (const t of ['Set up the loan', 'Prepare group and center', 'Group first, then center', 'Customer confirms', 'After you send']) expect(app.see(t)).toBe(true);
    expect(app.see('Credit approval')).toBe(false);
    await app.press('Credit → Operations → Finance → Repayment');
    for (const t of ['Credit approval', 'Pre-disbursement', 'Disbursement', 'Repayment']) expect(app.see(t)).toBe(true);
    await app.press('Credit approval');
    expect(app.see('Locked · finish stage 2 (Income assessment) first')).toBe(true);
    await app.unmount();
  });

  test('the card and the single primary follow the progress', async () => {
    for (const [progress, title, primary] of [
      ['income', 'Check household income', 'Assess income'],
      ['apply', 'Fill the loan application', 'Fill loan application'],
      ['later', 'Form the group', 'Open group'],
      ['ready', 'Confirm the loan with the customer', 'Confirm loan'],
    ]) {
      const app = await launch(R.APPLICATION_HUB, { progress });
      expect(cardText(app)).toContain(title);
      expect(app.see(primary)).toBe(true);
      await app.unmount();
    }
  });
});

describe('center, group and shell · the next step in words', () => {
  test('group: the card follows the real state and open requirements take you to their fix', async () => {
    const app = await launch(R.GROUP);
    expect(cardText(app)).toContain('Collect pledge signatures');
    expect(cardText(app)).toContain('4 of 5 signed');
    await app.press('Pledge 4 of 5'); // an open requirement is a link to its fix
    app.expectRoute(R.GROUP_PLEDGE);
    await app.back();
    await app.press('GRT not requested yet');
    expect(app.see('GRT opens after the pledge is signed')).toBe(true);
    await app.unmount();
  });

  test('durga group: training is the next step and its requirement opens the session', async () => {
    const app = await launch(R.GROUP, { group: 'durga' });
    expect(cardText(app)).toContain('Run training session CGT 3');
    expect(cardText(app)).toContain('CGT = Continuous Group Training');
    await app.press('Training · CGT 2 of 3');
    app.expectRoute(R.CGT_SESSION);
    expect(cardText(app)).toContain('Run training session CGT 3');
    await app.press('End session');
    app.expectRoute(R.GROUP);
    expect(cardText(app)).toContain('Collect pledge signatures');
    await app.unmount();
  });

  test('GRT requests: the card counts confirmed slots', async () => {
    const app = await launch(R.GRT_REQUESTS);
    expect(cardText(app)).toContain('0 of 2 slots confirmed');
    await app.press('Confirm slot');
    expect(cardText(app)).toContain('1 of 2 slots confirmed');
    await app.unmount();
  });

  test('worklist subtitles name the next action; the Centers tab says how to start', async () => {
    const credit = await launch(R.WORKLIST);
    expect(credit.see('Next: wait for credit')).toBe(true);
    expect(credit.see('Next: fix what credit sent back')).toBe(true);
    await credit.unmount();

    const kyc = await launch(R.WORKLIST, { stage: 'kyc_pending' });
    expect(kyc.see('Next: Aadhaar KYC')).toBe(true);
    await kyc.unmount();

    const grt = await launch(R.WORKLIST, { stage: 'grt_today' });
    expect(grt.see('Next: training session CGT 3')).toBe(true);
    await grt.unmount();

    const centers = await launch(R.CENTERS);
    expect(centers.see('Pick a center to see its groups')).toBe(true);
    await centers.unmount();
  });
});
