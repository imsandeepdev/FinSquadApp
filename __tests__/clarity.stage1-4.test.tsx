/**
 * Clarity checks for stages 1-4 (onboarding, application, center, group): every stage screen opens with one
 * NextStepCard that says what to do now (or who we wait for), has one primary button, the long forms advance part by
 * part, and the card changes as the user works. One launch() per test; every test unmounts.
 */
import { ReactTestInstance } from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import { ActionBar, AppButton, NextStepCard } from '../src/common/components';
import QuoteBar from '../src/agent/screens/Application/LoanApplication/QuoteBar';
import { MFI_ROUTES as R } from '../src/common/utils/const';

jest.useFakeTimers();

const textOf = (n: ReactTestInstance | string): string => (typeof n === 'string' ? n : n.children.map(c => textOf(c as any)).join(''));

const cards = (app: App) => app.tree.root.findAllByType(NextStepCard);
const cardText = (app: App) => textOf(cards(app).pop()!);
const primaries = (node: ReactTestInstance) => node.findAllByType(AppButton).filter(b => b.props.variant === 'primary');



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
