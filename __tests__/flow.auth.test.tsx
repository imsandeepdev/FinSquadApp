import { StyleSheet } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import * as roleProvider from '../src/utils/provider/roleProvider';
import { MFI_ROUTES as R } from '../src/utils/const';

jest.useFakeTimers();

const EMAIL = 'name@loansetu.in';
const GOOD = 'rakesh.verma@loansetu.in';

/** Fills the form like a user, taps Log in and lets the ~700 ms mock API answer. */
const logIn = async (app: App, password: string, email = GOOD) => {
  await app.type(EMAIL, email);
  await app.type('Password', password);
  await app.press('Log in');
  await app.wait(800);
};

describe('flow: Splash and Login', () => {
  test('Splash hands over to Login', async () => {
    const app = await launch('Splash');
    app.expectRoute('Login');
    expect(app.see('Welcome back')).toBe(true);
    await app.unmount();
  });

  test('right credentials land on Home', async () => {
    const app = await launch('Login');
    await logIn(app, 'secret1');
    app.expectRoute('Home');
    expect(app.see('Loan lifecycle')).toBe(true);
    await app.unmount();
  });

  test('Login greets, and the session card shows the real device (react-native-device-info)', async () => {
    const app = await launch('Login');
    expect(app.see('Welcome back')).toBe(true);
    expect(app.see('This phone gets its own session')).toBe(true);
    expect(app.see('Test Phone')).toBe(true); // getDeviceName(), not a hard-coded model
    expect(app.see('iOS 18.3')).toBe(true);
    expect(app.see('App 2.4.0')).toBe(true);
    await app.unmount();
  });

  test('every demo role card has the same height, so Branch Manager is not taller', async () => {
    const app = await launch('Login');
    const cardHeight = (label: string) => {
      const text = app.tree.root.findAll(n => (n.children as unknown[]).includes(label))[0];
      for (let n: ReactTestInstance | null = text; n; n = n.parent) {
        const h = StyleSheet.flatten(n.props.style)?.height;
        if (typeof h === 'number' && h > 60) {
          return h; // the card, not the 2-line label box
        }
      }
      return undefined;
    };
    const heights = ['Field Officer', 'Credit Officer', 'Branch Manager'].map(cardHeight);
    expect(heights[0]).toBeGreaterThan(60);
    expect(new Set(heights).size).toBe(1);
    await app.unmount();
  });

  test('Log in stays disabled until both fields are filled', async () => {
    const app = await launch('Login');
    await expect(app.press('Log in')).rejects.toThrow('disabled');
    await app.type(EMAIL, GOOD);
    await expect(app.press('Log in')).rejects.toThrow('disabled');
    await app.unmount();
  });

  test('an email without @ asks for the full email and does not count as an attempt', async () => {
    const app = await launch('Login');
    await logIn(app, 'secret1', 'rakesh');
    app.expectRoute('Login');
    expect(app.see('Enter the full email your branch gave you.')).toBe(true);
    expect(app.see('Email or password is incorrect.')).toBe(false);
    await app.unmount();
  });

  test('wrong password shows the plain error, no codes', async () => {
    const app = await launch('Login');
    await logIn(app, 'wrong');
    app.expectRoute('Login');
    expect(app.see('Email or password is incorrect.')).toBe(true);
    expect(app.text()).not.toMatch(/401|INVALID|RATE_LIMITED/);
    // typing again clears the message
    await app.type('Password', 'secret1');
    expect(app.see('Email or password is incorrect.')).toBe(false);
    await app.unmount();
  });

  test('3 wrong attempts lock Log in with a 15 minute countdown, then it unlocks', async () => {
    const app = await launch('Login');
    for (let i = 0; i < 3; i++) {
      expect(app.see('Too many login attempts')).toBe(false);
      await logIn(app, 'wrong');
    }
    expect(app.see('Too many login attempts')).toBe(true);
    expect(app.see('Try again in 15 minutes.')).toBe(true);
    expect(app.see('15:00')).toBe(true);

    await app.type('Password', 'secret1');
    await expect(app.press('Log in')).rejects.toThrow('disabled');

    await app.wait(1000);
    expect(app.see('14:59')).toBe(true);
    await app.wait(61 * 1000);
    expect(app.see('13:58')).toBe(true);

    await app.wait(14 * 60 * 1000);
    expect(app.see('Too many login attempts')).toBe(false);
    await app.press('Log in');
    await app.wait(800);
    app.expectRoute('Home');
    await app.unmount();
  });

  describe('demo role chooser', () => {
    afterEach(() => jest.restoreAllMocks());

    const chosenRole = async (pick?: string) => {
      const real = roleProvider.useRole;
      const seen: string[] = [];
      jest.spyOn(roleProvider, 'useRole').mockImplementation(() => {
        const r = real();
        return { ...r, setRole: next => { seen.push(next); r.setRole(next); } };
      });
      const app = await launch('Login');
      if (pick) {
        await app.press(pick);
      }
      await logIn(app, 'secret1');
      app.expectRoute('Home');
      await app.unmount();
      return seen;
    };

    test('Field Officer is the default', async () => {
      expect(await chosenRole()).toEqual(['FIELD_OFFICER']);
    });
    test.each([
      ['Credit Officer', 'CREDIT_OFFICER'],
      ['Branch Manager', 'BRANCH_MANAGER'],
      ['Field Officer', 'FIELD_OFFICER'],
    ])('picking %s signs in as %s', async (label, role) => {
      expect(await chosenRole(label)).toEqual([role]);
    });
  });

  test('Profile > Log out returns to Login', async () => {
    const app = await launch(R.PROFILE);
    await app.press('Log out');
    expect(app.see('Log out?')).toBe(true); // custom confirm dialog
    app.expectRoute(R.PROFILE);
    await app.press('Log out', { exact: true });
    app.expectRoute('Login');
    jest.restoreAllMocks();
    await app.unmount();
  });
});

describe('flow: Loan journey guide', () => {
  test('Home "10 stages" opens the guide, back returns to Home', async () => {
    const app = await launch();
    await app.press('10 stages');
    app.expectRoute(R.JOURNEY_GUIDE);
    expect(app.see('Loan journey')).toBe(true);
    expect(app.see('10 stages · who does what')).toBe(true);
    await app.back();
    app.expectRoute('Home');
    await app.unmount();
  });

  test('More > "How the loan journey works" opens the guide', async () => {
    const app = await launch();
    await app.press('More');
    await app.press('How the loan journey works');
    app.expectRoute(R.JOURNEY_GUIDE);
    await app.unmount();
  });

  test('shows the hero numbers, legend and all 10 stages', async () => {
    const app = await launch(R.JOURNEY_GUIDE);
    expect(app.see('From first visit to last instalment')).toBe(true);
    expect(app.see('17')).toBe(true);
    expect(app.see('open items in 4 stages')).toBe(true);
    ['Field officer', 'Customer', 'Group', 'Credit team', 'Operations', 'Finance'].forEach(a => expect(app.see(a)).toBe(true));
    ['5 open', '2 open', '7 open', '3 open'].forEach(b => expect(app.see(b)).toBe(true));
    expect(app.see('Capture the customer, verify Aadhaar and photo, run the credit check.')).toBe(true);
    await app.unmount();
  });

  test.each([
    [1, 'Customer onboarding', R.NEW_CUSTOMER],
    [2, 'Loan application', R.LOAN_APPLICATION],
    [3, 'Center formation', 'Centers'],
    [4, 'Group formation', R.GROUP],
    [5, 'Income assessment', R.INCOME_ASSESSMENT],
    [6, 'Loan confirmation', R.KFS],
    [7, 'Credit approval', R.WORKLIST],
    [8, 'Pre-disbursement', R.PRE_DISBURSEMENT],
    [9, 'Disbursement', R.DISBURSEMENT],
    [10, 'Repayment', 'Collect'],
  ])('stage %i card "%s" opens %s', async (_n, title, route) => {
    const app = await launch(R.JOURNEY_GUIDE);
    await app.press(title);
    app.expectRoute(route);
    await app.unmount();
  });

  test('stage 7 opens the credit worklist', async () => {
    const app = await launch(R.JOURNEY_GUIDE);
    await app.press('Credit approval');
    expect(app.see('Awaiting credit approval')).toBe(true);
    await app.unmount();
  });
});
