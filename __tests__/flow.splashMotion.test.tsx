import { launch } from './helpers/flow';

// Motion on (it is off under jest by default, where Splash hands over instantly).
jest.mock('../src/common/utils/motion', () => ({ ...jest.requireActual('../src/common/utils/motion'), motionEnabled: () => true }));
jest.useFakeTimers();

describe('Splash with motion on', () => {
  test('stays ~1.6 s, then replaces itself with Login', async () => {
    const app = await launch('Splash');
    app.expectRoute('Splash');
    expect(app.see('Lending partner: LoanSetu Finance Ltd')).toBe(true);
    await app.wait(1500);
    app.expectRoute('Splash');
    await app.wait(200);
    app.expectRoute('Login');
    await app.unmount();
  });

  test('leaving early cancels the hand-over', async () => {
    const error = jest.spyOn(console, 'error');
    const app = await launch('Splash');
    await app.unmount();
    await app.wait(3000);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
