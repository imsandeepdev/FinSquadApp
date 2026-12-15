/**
 * Flow tests for group setup (stage 5). The group comes first and the center last: name, members, verification, roles, pledge,
 * training, Branch Manager test + approval, then "assign to a center" (only for an approved group).
 * Covers the three parts of Create group, the member verification sheet, the full lifecycle (create -> verify -> pledge -> CGT 1-3
 * -> GRT request -> Branch Manager passes and approves -> assign -> ACTIVE in Center detail), add / remove members and the back stack.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { formatINR } from '../src/utils/format';
import { completeCgt, createGroup, getCreatedGroups, resetCreatedGroups, setVerification, signPledge } from '../src/screens/Microfinance/Group/groupStore';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); });
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);

/** A control found by its accessibility label: the radio row "Leader: Savitri Verma", "Remove Babli Nishad"... */
const tap = (app: App, label: string) =>
  act(() => app.tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').pop()!.props.onPress({ nativeEvent: {} }));
const count = (app: App, label: string) => app.tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length;

/** The X / back button of the header. */
const pressHeaderClose = (app: App) =>
  act(() => {
    let node = app.tree.root.findAll(n => n.props.name === 'x')[0];
    while (typeof node.props.onPress !== 'function') node = node.parent!;
    node.props.onPress({ nativeEvent: {} });
  });

/** Draws a stroke on the open signature pad and confirms. */
const sign = async (app: App) => {
  await act(() =>
    app.tree.root.findAll(n => typeof n.props.onMoveShouldSetResponder === 'function').pop()!.props.onResponderGrant({
      nativeEvent: { locationX: 4, locationY: 5 },
      touchHistory: { touchBank: [], numberActiveTouches: 0, indexOfSingleActiveTouch: -1, mostRecentTimeStamp: 0 },
    }),
  );
  await app.press('Done', { exact: true });
};

// Savitri, Radha and Sarita are fully verified; Munni has no house photo yet (the demo data of the candidates).
const FOUR = ['Savitri Verma', 'Radha Maurya', 'Sarita Devi', 'Munni Bind'];
const FOUR_TOTAL = 30000 + 20000 + 25000 + 30000;
const MEMBERS = [
  { name: 'Savitri Verma', appId: 'APP-1071', amount: 30000, role: 'Leader' as const },
  { name: 'Radha Maurya', appId: 'APP-1078', amount: 20000, role: 'Secretary' as const },
  { name: 'Sarita Devi', appId: 'APP-1079', amount: 25000, role: 'Member' as const },
  { name: 'Munni Bind', appId: 'APP-1080', amount: 30000, role: 'Member' as const },
];
const made = (members = MEMBERS, plannedCenter?: string) => createGroup({ name: 'Laxmi JLG-5', plannedCenter, members });

/** Name part done with the first suggestion, now on Members. */
const toMembers = async (app: App) => {
  await app.press('Laxmi JLG-5');
  await app.press('Next: Members');
};
const pickFour = async (app: App) => {
  for (const n of FOUR) await app.press(n);
};

let errors: jest.SpyInstance;
beforeEach(() => {
  resetCreatedGroups();
  errors = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  expect(errors.mock.calls.map(c => String(c[0]).slice(0, 200))).toEqual([]);
  errors.mockRestore();
  jest.restoreAllMocks();
});

describe('Create group · part 1, the name (no center to choose)', () => {
  test('has no center step, suggests free names, and blocks an empty or used name', async () => {
    const app = await launch(R.CREATE_GROUP);
    expect(app.see('Create a group')).toBe(true);
    expect(app.see('Step 5 of 10 · New group')).toBe(true);
    expect(app.see('No center yet')).toBe(true);
    expect(app.see('it will join a center only after the Branch Manager approves it')).toBe(true);
    expect(app.see('Do this now')).toBe(true);
    expect(app.see('Members in a group should live close together and trust each other.')).toBe(true);
    expect(app.see('Laxmi JLG-5')).toBe(true); // next free numbers after JLG-1..4
    expect(app.see('Durga JLG-6')).toBe(true);

    await stuck(app, 'Next: Members');
    expect(app.see('Enter a group name')).toBe(true);

    await app.type('e.g. Laxmi JLG-5', 'Laxmi JLG-2');
    expect(app.see('Laxmi JLG-2 is already used by another group')).toBe(true);
    await stuck(app, 'Next: Members');

    await app.press('Durga JLG-6'); // a chip fills the name
    await app.press('Next: Members');
    expect(app.see('Pick who is in the group')).toBe(true);
    await app.unmount();
  });

  test('opened from a center screen it only shows the planned center as a hint', async () => {
    const app = await launch(R.CREATE_GROUP, { centerCode: 'RMP-C04' });
    expect(app.see('Planned center: Rampur Center 04')).toBe(true);
    expect(app.see('RMP-C04 · it will join a center only after the Branch Manager approves it')).toBe(true);
    await app.unmount();
  });

  test('leaving a half-made group asks to discard; an untouched form just closes', async () => {
    const app = await launch(R.CENTER_DETAIL);
    await app.press('Create a group');
    await pressHeaderClose(app); // nothing typed yet: closes without asking
    app.expectRoute(R.CENTER_DETAIL);
    expect(app.see('Discard changes?')).toBe(false);
    await app.press('Create a group');
    await app.type('e.g. Laxmi JLG-5', 'Ganga JLG-7');
    await pressHeaderClose(app);
    // the custom dialog (not the system alert) asks first
    expect(app.see('Discard changes?')).toBe(true);
    app.expectRoute(R.CREATE_GROUP);
    await app.press('Keep editing', { exact: true });
    expect(app.see('Discard changes?')).toBe(false);
    app.expectRoute(R.CREATE_GROUP);
    await pressHeaderClose(app);
    await app.press('Discard', { exact: true });
    app.expectRoute(R.CENTER_DETAIL);
    await app.unmount();
  });
});

describe('Create group · part 2, the members', () => {
  test('needs 4 members, says how many more, and explains every blocked row and every missing check', async () => {
    const app = await launch(R.CREATE_GROUP);
    await toMembers(app);
    await stuck(app, 'Next: Roles');
    expect(app.see('Pick 4 more to reach 4')).toBe(true);
    expect(app.see('0 of 4 minimum · up to 10')).toBe(true);

    expect(app.see('In Durga JLG-3')).toBe(true);
    expect(app.see('Already in Durga JLG-3')).toBe(true);
    expect(app.see('Same household as Kamla Yadav · one member per household')).toBe(true);
    expect(app.see('members must be within 1 km')).toBe(true);
    expect(app.see('Repays Weekly · this group repays Monthly')).toBe(true);
    await stuck(app, 'Mamta Yadav'); // blocked rows cannot be ticked
    await stuck(app, 'Kiran Pal');

    // people who are not fully verified can still join, and say what is missing
    expect(app.see('Missing: house photo')).toBe(true);
    expect(app.see('Missing: credit check')).toBe(true);
    expect(app.see('Missing: Voter ID')).toBe(true);

    await app.press('Savitri Verma');
    await app.press('Radha Maurya');
    expect(app.see('Pick 2 more to reach 4')).toBe(true);
    expect(app.see('2 picked · tap a name to remove')).toBe(true);
    await app.press('Sarita Devi');
    await app.press('Munni Bind');
    await app.press('Next: Roles');
    expect(app.see('Choose a Leader and a Secretary')).toBe(true);
    await app.unmount();
  });

  test('"Verified only" hides people with missing checks; "Complete" finishes them without leaving the list', async () => {
    const app = await launch(R.CREATE_GROUP);
    await toMembers(app);
    expect(app.see('Babli Nishad')).toBe(true);
    await app.press('Verified only');
    expect(app.see('Babli Nishad')).toBe(false);
    expect(app.see('Munni Bind')).toBe(false);
    expect(app.see('Savitri Verma')).toBe(true);
    await app.press('All customers');
    expect(app.see('Babli Nishad')).toBe(true);

    await tap(app, 'Complete checks for Babli Nishad');
    expect(app.see('Verify · Babli Nishad')).toBe(true);
    expect(app.see('4 of 5')).toBe(true);
    await app.press('Upload Voter ID');
    await app.press('Choose from gallery'); // the upload sheet: camera or gallery
    expect(app.see('Voter ID uploaded')).toBe(true);
    expect(app.see('Babli Nishad is fully verified')).toBe(true);
    await app.press('Close');
    expect(app.see('Missing: Voter ID')).toBe(false);
    await app.press('Verified only');
    expect(app.see('Babli Nishad')).toBe(true); // verified now, so she stays
    await app.unmount();
  });

  test('Select all eligible ticks everyone who can join; Clear all and the name chips undo it', async () => {
    const app = await launch(R.CREATE_GROUP);
    await toMembers(app);
    await app.press('Select all eligible');
    expect(app.see('6 of 4 minimum · up to 10')).toBe(true);
    expect(app.see('6 picked')).toBe(true);
    expect(app.see('Clear all')).toBe(true);
    expect(app.see('Enough to form the group')).toBe(true);
    await app.press('Babli'); // the chip in the strip removes that person
    expect(app.see('5 picked')).toBe(true);
    await app.press('Select all eligible');
    expect(app.see('6 picked')).toBe(true);
    await app.press('Clear all');
    expect(app.see('0 of 4 minimum')).toBe(true);
    await app.unmount();
  });

  test('search narrows the list; Back and the header step to the previous part', async () => {
    const app = await launch(R.CREATE_GROUP);
    await toMembers(app);
    await app.type('Name or APP- id', 'babli');
    expect(app.see('Babli Nishad')).toBe(true);
    expect(app.see('Radha Maurya')).toBe(false);
    await app.type('Name or APP- id', 'zzz');
    expect(app.see('No matching customers.')).toBe(true);

    await pressHeaderClose(app); // part 2 -> part 1, not out of the screen
    app.expectRoute(R.CREATE_GROUP);
    expect(app.see('Give the group a name')).toBe(true);
    expect(app.see('Laxmi JLG-5')).toBe(true);
    await app.press('Next: Members');
    await app.press('Back');
    expect(app.see('Give the group a name')).toBe(true);
    await app.unmount();
  });
});

describe('Create group · part 3, roles and review', () => {
  test('needs a Leader and a Secretary, nobody holds both, review shows the checks and the total', async () => {
    const app = await launch(R.CREATE_GROUP);
    await toMembers(app);
    await pickFour(app);
    await app.press('Next: Roles');
    await stuck(app, 'Create group');
    expect(app.see('Choose a Leader to continue')).toBe(true);
    expect(app.see('Speaks for the group')).toBe(true);
    expect(app.see('Keeps the attendance')).toBe(true);

    await tap(app, 'Leader: Savitri Verma');
    expect(app.see('Choose a Secretary to continue')).toBe(true);
    await tap(app, 'Secretary: Savitri Verma'); // moves her over: she can not hold both
    expect(app.see('Choose a Leader to continue')).toBe(true);
    await tap(app, 'Leader: Radha Maurya');
    expect(app.see('Leader · ₹20,000')).toBe(true);
    expect(app.see('Secretary · ₹30,000')).toBe(true);
    expect(app.see('Member · ₹25,000')).toBe(true);

    // review: the group is not in a center yet
    expect(app.see('Laxmi JLG-5')).toBe(true);
    expect(app.see('Not in a center yet')).toBe(true);
    expect(app.see(formatINR(FOUR_TOTAL))).toBe(true);
    for (const check of ['4 members · a group needs 4 to 10', 'Everyone repays Monthly', 'Everyone lives within 1 km', 'One member per household']) {
      expect(app.see(check)).toBe(true);
    }
    expect(app.see('Check the group, then create it')).toBe(true);
    await app.unmount();
  });

  test('a person removed in Members loses their role', async () => {
    const app = await launch(R.CREATE_GROUP);
    await toMembers(app);
    await pickFour(app);
    await app.press('Next: Roles');
    await tap(app, 'Leader: Savitri Verma');
    await tap(app, 'Secretary: Radha Maurya');
    await app.press('Back');
    await app.press('Savitri'); // remove her from the strip
    await app.press('Babli Nishad');
    await app.press('Next: Roles');
    expect(app.see('Choose a Leader to continue')).toBe(true);
    await app.unmount();
  });
});

describe('Create group · done', () => {
  test('Create group opens the group (no center yet) and Back goes to where it started, not to the finished wizard', async () => {
    const center = await launch(R.CENTER_DETAIL);
    await center.press('Create a group');
    await toMembers(center);
    await pickFour(center);
    await center.press('Next: Roles');
    await tap(center, 'Leader: Savitri Verma');
    await tap(center, 'Secretary: Radha Maurya');
    await center.press('Create group');

    center.expectRoute(R.GROUP);
    expect(center.see('Group created · Laxmi JLG-5')).toBe(true); // the toast
    expect(center.see('Step 5 of 10 · Not in a center yet')).toBe(true);
    expect(center.see('Forming')).toBe(false); // 4 members: it is at the verification step
    expect(center.see('Group setup · step 3 of 8')).toBe(true);
    expect(center.see('Verify every member')).toBe(true); // Munni has no house photo yet
    expect(getCreatedGroups()).toEqual([
      expect.objectContaining({
        id: 'new-1',
        name: 'Laxmi JLG-5',
        plannedCenter: 'RMP-C04',
        pledgeSigned: 0,
        cgtDone: 0,
        grt: 'none',
        status: 'Forming',
        members: [
          expect.objectContaining({ name: 'Savitri Verma', role: 'Leader', amount: 30000 }),
          expect.objectContaining({ name: 'Radha Maurya', role: 'Secretary' }),
          expect.objectContaining({ name: 'Sarita Devi', role: 'Member' }),
          expect.objectContaining({ name: 'Munni Bind', role: 'Member' }),
        ],
      }),
    ]);
    expect(getCreatedGroups()[0].centerCode).toBeUndefined();
    await center.back();
    center.expectRoute(R.CENTER_DETAIL); // not the finished CreateGroup
    // the group is not in the center: it waits for approval, with its setup step
    expect(center.see('Waiting for approval')).toBe(true);
    expect(center.see('Step 3 of 8 · Verify members · 1 left')).toBe(true);
    expect(center.see('Groups · 2 active · 3 waiting')).toBe(true);
    await center.press('Laxmi JLG-5');
    center.expectRoute(R.GROUP);
    await center.unmount();
  });

  test('a new group is in no center: Center detail lists it only under "Waiting for approval"', async () => {
    made(MEMBERS, 'RMP-C04');
    const center = await launch(R.CENTER_DETAIL);
    expect(center.see('Waiting for approval')).toBe(true);
    expect(center.see('Waiting for approval')).toBe(true);
    expect(center.see('Groups · 2 active · 3 waiting')).toBe(true);
    expect(center.see('Target 4 groups')).toBe(true);
    await center.unmount();

    const other = await launch(R.CENTER_DETAIL, { code: 'KTH-C02' }); // planned for Rampur, so not here
    expect(other.see('Laxmi JLG-5')).toBe(false);
    expect(other.see('The groups of this center are not part of the demo data.')).toBe(true);
    await other.unmount();
  });
});

describe('Member verification', () => {
  test('the sheet lists the 5 checks; each action really completes its check; the last one verifies the member', async () => {
    const id = made();
    const app = await launch(R.GROUP, { group: id });
    expect(app.see('3 of 4 members verified')).toBe(true); // card progress
    expect(app.see('All members verified (3 of 4)')).toBe(true);
    await app.press('All members verified (3 of 4)'); // a requirement line points to the first member with missing checks
    expect(app.see('Verify · Munni Bind')).toBe(true);
    for (const label of ['Aadhaar KYC', 'Live photo · face match', 'House photo · geo-tagged within 1 km', 'ID proof · Voter ID', 'Credit check']) {
      expect(app.see(label)).toBe(true);
    }
    expect(app.see('4 of 5')).toBe(true);
    await app.press('Take house photo');
    expect(app.see('Upload house photo')).toBe(true); // the geo-tagged photo is camera only
    expect(app.see('Choose from gallery')).toBe(false);
    await app.press('Take a photo');
    expect(app.see('House photo saved')).toBe(true);
    expect(app.see('Geo-tagged · 820 m')).toBe(true); // distance of Munni's house to the meeting point
    expect(app.see('Munni Bind is fully verified')).toBe(true);
    await app.press('Close');
    expect(app.see('All members verified (4 of 4)')).toBe(true);
    expect(app.see('Verify every member')).toBe(false);
    expect(app.see('Collect pledge signatures')).toBe(true);
    await app.unmount();
  });

  test('every check has its own action and a member row opens the sheet', async () => {
    const id = made();
    setVerification('APP-1080', { aadhaar: false, livePhoto: false, idProof: false, creditCheck: false });
    const app = await launch(R.GROUP, { group: id });
    await app.press('0 of 5 checks'); // the member's row
    for (const [action, toast] of [
      ['Verify Aadhaar (OTP)', 'Aadhaar verified by OTP'],
      ['Take live photo', 'Live photo saved · face match 96%'],
      ['Upload Voter ID', 'Voter ID uploaded'],
      ['Run credit check', 'Credit check done'],
    ]) {
      await app.press(action);
      if (action === 'Upload Voter ID') await app.press('Take a photo'); // photo checks open the upload sheet
      expect(app.see(toast)).toBe(true);
    }
    expect(app.see('4 of 5')).toBe(true);
    await app.unmount();
  });
});

describe('Group setup · the full lifecycle of a group made on the phone', () => {
  test('verify -> pledge -> CGT 1-3 -> request GRT -> Branch Manager passes and approves -> assign to a center -> ACTIVE', async () => {
    const id = made(MEMBERS, 'RMP-C04');

    // can not be sent to the Branch Manager while a member is unverified
    const gate = await launch(R.GRT_REQUEST, { group: id });
    expect(gate.see('Not ready for the group test yet')).toBe(true);
    expect(gate.see('Verify all members first: 1 left')).toBe(true);
    await stuck(gate, 'Request GRT');
    await gate.unmount();

    const app = await launch(R.GROUP, { group: id });
    expect(app.see('Group setup · step 3 of 8')).toBe(true);
    expect(app.see('Not in a center yet')).toBe(true);

    // ③ verify
    await app.press('Verify members (1 left)');
    await app.press('Take house photo');
    await app.press('Take a photo');
    await app.press('Close');

    // ⑤ pledge: the whole group signs on the pledge screen
    expect(app.see('Group setup · step 5 of 8')).toBe(true);
    await app.press('Collect pledge signatures (0 of 4)');
    app.expectRoute(R.GROUP_PLEDGE);
    for (const first of ['Savitri', 'Radha', 'Sarita', 'Munni']) {
      await app.press(`${first}: sign or thumb`);
      await sign(app);
    }
    expect(app.see('All 4 members signed')).toBe(true);
    expect(getCreatedGroups()[0].pledgeSigned).toBe(4);
    await app.press('Back to group');
    app.expectRoute(R.GROUP);
    expect(app.see('Pledge 4 of 4')).toBe(true);

    // ⑥ three training sessions, each back to the group
    for (const no of [1, 2, 3]) {
      expect(app.see('Group setup · step 6 of 8')).toBe(true);
      await app.press(`Start CGT ${no}`);
      app.expectRoute(R.CGT_SESSION);
      expect(app.see(`CGT ${no} of 3`)).toBe(true);
      await app.press('End session');
      app.expectRoute(R.GROUP);
      expect(app.see(`CGT ${no} saved`)).toBe(true);
    }
    expect(getCreatedGroups()[0].cgtDone).toBe(3);

    // ⑦ send to the Branch Manager: the center step is locked until approval
    expect(app.see('Group setup · step 7 of 8')).toBe(true);
    await stuck(app, 'Choose a center');
    await app.press('Center', { exact: true }); // the locked step 8 says why
    expect(app.see('Locked · the Branch Manager must approve the group first')).toBe(true);
    await app.press('Request GRT');
    app.expectRoute(R.GRT_REQUEST);
    await app.press('Request GRT');
    app.expectRoute(R.GRT_REQUESTS);
    expect(getCreatedGroups()[0].grt).toBe('requested');
    expect(app.see('Verification summary: 4 of 4 members verified, documents attached')).toBe(true);
    expect(app.see('Tue 03 Nov · 11:00 AM')).toBe(true);
    await app.press('Confirm slot'); // our group's card is the last one
    await app.press('Start GRT · Laxmi JLG-5');
    app.expectRoute(R.GRT_CONDUCT);
    await app.press('Submit GRT');
    app.expectRoute(R.GRT_REQUESTS); // a passed GRT is not an approval yet
    expect(getCreatedGroups()[0].grt).toBe('passed');
    expect(getCreatedGroups()[0].approvedBy).toBeUndefined();
    expect(app.see('Approve Laxmi JLG-5')).toBe(true);
    await app.press('Approve group · Laxmi JLG-5');
    expect(app.see('Laxmi JLG-5 approved · it can join a center now')).toBe(true);
    expect(getCreatedGroups()[0].approvedBy).toEqual({ name: 'Rajesh Tiwari', at: '03 Nov' });
    await app.press('Back to group');
    app.expectRoute(R.GROUP);

    // ⑧ assign to a center: full centers are greyed and say why
    expect(app.see('Approved by Rajesh Tiwari · 03 Nov')).toBe(true);
    expect(app.see('Group setup · step 8 of 8')).toBe(true);
    await app.press('Assign to a center');
    expect(app.see('Full · 3 of 3 groups')).toBe(true); // Bhatpur
    expect(app.see('Within 1 km of the group')).toBe(true);
    await stuck(app, 'Choose a center');
    await app.press('Rampur Center 04');
    await app.press('Assign to Rampur Center 04');
    expect(app.see('Laxmi JLG-5 is now active in Rampur Center 04')).toBe(true);
    expect(getCreatedGroups()[0]).toEqual(expect.objectContaining({ centerCode: 'RMP-C04', status: 'Active' }));
    expect(app.see('Laxmi JLG-5 meets in Rampur Center 04.')).toBe(true);
    expect(app.see('Confirm the loan with the customer')).toBe(true); // income was assessed before the application
    await app.unmount();

    // the group is ACTIVE in the center and counted there
    const center = await launch(R.CENTER_DETAIL);
    expect(center.see('Groups · 3 active · 2 waiting')).toBe(true);
    expect(center.see('Laxmi JLG-5')).toBe(true);
    expect(center.see('approved by Rajesh Tiwari')).toBe(true);
    await center.press('Laxmi JLG-5');
    center.expectRoute(R.GROUP);
    await center.unmount();
    const list = await launch(R.CENTERS);
    expect(list.see('Groups 3 active · 2 waiting · target 4 · 14 members')).toBe(true);
    await list.unmount();
  });

  test('a failed GRT is not an approval: the group can ask again and the center stays locked', async () => {
    const id = made();
    setVerification('APP-1080', { housePhoto: 820 });
    for (let i = 0; i < 4; i++) signPledge(id);
    for (const no of [1, 2, 3]) completeCgt(id, no);

    const app = await launch(R.GRT_REQUEST, { group: id });
    expect(app.see('4 of 4 members verified')).toBe(true); // the ready checks
    await app.press('Request GRT');
    app.expectRoute(R.GRT_REQUESTS);
    await app.press('Start GRT · Laxmi JLG-5');
    await app.press('Savitri Verma'); // two members fail: 2 of 4 pass, 4 are needed
    await app.press('Radha Maurya');
    await app.press('Submit GRT');
    expect(app.see('GRT not passed')).toBe(true);
    expect(getCreatedGroups()[0].grt).toBe('failed');
    await app.unmount();

    const group = await launch(R.GROUP, { group: id });
    expect(group.see('Ask for a new group test (GRT)')).toBe(true);
    expect(group.see('Group setup · step 7 of 8')).toBe(true);
    await stuck(group, 'Choose a center'); // never without approval
    expect(getCreatedGroups()[0].approvedBy).toBeUndefined();
    await group.press('Request GRT'); // ask again
    group.expectRoute(R.GRT_REQUEST);
    await group.unmount();
  });

  test('pledge and training screens return to the group, never stack a second copy of it', async () => {
    const id = made(MEMBERS, 'RMP-C04');
    setVerification('APP-1080', { housePhoto: 820 });
    const app = await launch(R.CENTER_DETAIL);
    await app.press('Laxmi JLG-5');
    app.expectRoute(R.GROUP);
    await app.press('Collect pledge signatures (0 of 4)');
    for (const first of ['Savitri', 'Radha', 'Sarita', 'Munni']) {
      await app.press(`${first}: sign or thumb`);
      await sign(app);
    }
    await app.press('Back to group');
    app.expectRoute(R.GROUP);
    await app.press('Start CGT 1');
    await app.press('End session');
    app.expectRoute(R.GROUP);
    expect(getCreatedGroups().find(g => g.id === id)!.cgtDone).toBe(1);
    await app.back(); // one Back from the group lands on the center again
    app.expectRoute(R.CENTER_DETAIL);
    await app.unmount();
  });
});

describe('Add and remove members of a group made on the phone', () => {
  test('the sheet adds to the stored group; a plain member can be removed (with a confirm), Leader and Secretary stay', async () => {
    const id = made(MEMBERS.slice(0, 2));
    const app = await launch(R.GROUP, { group: id });
    expect(app.see('Add 2 more members')).toBe(true);
    expect(app.see('2 members · need 4 to 10')).toBe(true);
    await app.press('Add members');

    expect(app.see('2 of 10 max')).toBe(true);
    expect(app.see('Select all eligible')).toBe(true);
    expect(app.see('APP-1071')).toBe(false); // people already placed are not offered again
    expect(app.see('APP-1078')).toBe(false);
    expect(app.see('APP-1072')).toBe(false);
    await app.press('Select all eligible');
    expect(app.see('6 of 10 max')).toBe(true);
    await app.press('Add 4 members');
    expect(app.see('4 members added')).toBe(true);
    expect(getCreatedGroups()[0].members).toHaveLength(6);
    expect(app.see('Verify members (3 left)')).toBe(true); // Munni, Phulmati and Babli miss checks
    expect(app.see('Step 5 of 10 · Not in a center yet')).toBe(true);

    expect(count(app, 'Remove Savitri Verma')).toBe(0);
    expect(count(app, 'Remove Radha Maurya')).toBe(0);
    await tap(app, 'Remove Babli Nishad');
    expect(app.see('Remove Babli Nishad?')).toBe(true); // custom confirm dialog
    await app.press('Remove', { exact: true });
    expect(app.see('Babli Nishad removed from Laxmi JLG-5')).toBe(true);
    expect(getCreatedGroups()[0].members).toHaveLength(5);
    expect(app.see('Verify members (2 left)')).toBe(true);
    await app.unmount();
  });

  test('Cancel in the confirm keeps the member', async () => {
    const id = made();
    const app = await launch(R.GROUP, { group: id });
    await tap(app, 'Remove Sarita Devi');
    await app.press('Cancel', { exact: true });
    expect(getCreatedGroups().find(g => g.id === id)!.members).toHaveLength(4);
    await app.unmount();
  });

  test('Center detail: a waiting group has an "Add members" quick action that opens the same sheet', async () => {
    made(MEMBERS.slice(0, 3), 'RMP-C04');
    const app = await launch(R.CENTER_DETAIL);
    expect(app.see('Step 2 of 8 · Add members')).toBe(true);
    await app.press('Add members');
    expect(app.see('3 of 10 max')).toBe(true);
    await app.press('Babli Nishad');
    await app.press('Add 1 member');
    expect(app.see('1 member added')).toBe(true);
    expect(getCreatedGroups()[0].members).toHaveLength(4);
    expect(app.see('Step 3 of 8 · Verify members · 1 left')).toBe(true); // Babli has no Voter ID yet
    await app.unmount();
  });

  test('the Members step of the setup row opens the sheet too', async () => {
    const id = made(MEMBERS.slice(0, 2));
    const app = await launch(R.GROUP, { group: id });
    await tap(app, 'Step 2: Add members (4 to 10)');
    expect(app.see('2 of 10 max')).toBe(true);
    await app.unmount();
  });
});

describe('Group setup · everywhere the 8 steps show', () => {
  test('demo groups: Laxmi JLG-2 is at step 5, Durga JLG-3 at step 6; the row follows what the screen asks', async () => {
    const laxmi = await launch(R.GROUP);
    expect(laxmi.see('Group setup · step 5 of 8')).toBe(true);
    expect(laxmi.see('All members verified (5 of 5)')).toBe(true);
    expect(laxmi.see('Choose a center')).toBe(true);
    await stuck(laxmi, 'Choose a center'); // not approved yet
    await tap(laxmi, 'Step 5: Members sign the pledge');
    laxmi.expectRoute(R.GROUP_PLEDGE);
    await laxmi.unmount();

    const durga = await launch(R.GROUP, { group: 'durga' });
    expect(durga.see('Group setup · step 6 of 8')).toBe(true);
    await tap(durga, 'Step 6: Three training sessions (CGT 1–3)');
    durga.expectRoute(R.CGT_SESSION);
    await durga.unmount();

    const passed = await launch(R.GROUP, { grt: 'passed' }); // a passed demo GRT counts as approved and assigned
    expect(passed.see('Approved by Rajesh Tiwari · 03 Nov')).toBe(true);
    expect(passed.see('Laxmi JLG-2 meets in Rampur Center 04.')).toBe(true);
    await passed.unmount();
  });

  test('Center detail lists active groups, and puts the demo groups under "Waiting for approval" with their step', async () => {
    const app = await launch(R.CENTER_DETAIL);
    expect(app.see('Groups · 2 active · 2 waiting')).toBe(true);
    expect(app.see('Target 4 groups')).toBe(true);
    expect(app.see('Waiting for approval')).toBe(true);
    expect(app.see('Step 5 of 8 · Collect pledge signatures')).toBe(true);
    expect(app.see('Step 6 of 8 · Training · CGT 3 of 3')).toBe(true);
    expect(app.see('Laxmi JLG-1')).toBe(true);
    await app.press('Durga JLG-3');
    app.expectRoute(R.GROUP);
    await app.unmount();

    const pending = await launch(R.CENTER_DETAIL, { code: 'Pending' });
    expect(pending.see('Waiting')).toBe(true);
    await pending.unmount();
  });

  test('Journey guide: "Set up a group · 8 steps", each step opens its screen', async () => {
    const app = await launch(R.JOURNEY_GUIDE);
    expect(app.see('Set up a group · 8 steps')).toBe(true);
    for (const t of ['Name the group', 'Add members (4 to 10)', 'Verify every member', 'Choose Leader and Secretary', 'Members sign the pledge', 'Three training sessions', 'Send to the Branch Manager', 'Join a center']) {
      expect(app.see(t)).toBe(true);
    }
    await app.press('Members sign the pledge');
    app.expectRoute(R.GROUP_PLEDGE);
    await app.back();
    await app.press('Name the group');
    app.expectRoute(R.CREATE_GROUP);
    await app.back();
    await app.press('Join a center');
    app.expectRoute('Centers');
    await app.unmount();
  });
});

describe('Entry points', () => {
  test('Center form: groups join the center after approval, there is no "Add new group"', async () => {
    const app = await launch(R.CENTER_FORM);
    await app.press('Next: meeting');
    expect(app.see('Groups join this center after the Branch Manager approves them.')).toBe(true);
    expect(app.see('Add new group')).toBe(false);
    await app.unmount();
  });

  test('Center detail: "Create a group" carries the planned center as a hint', async () => {
    const app = await launch(R.CENTER_DETAIL);
    expect(app.see('The new group joins this center only after the Branch Manager approves it.')).toBe(true);
    await app.press('Create a group');
    app.expectRoute(R.CREATE_GROUP);
    expect(app.see('Planned center: Rampur Center 04')).toBe(true);
    await app.unmount();
  });

  test('Hub: the group row starts a group, the center row is locked until the group is approved', async () => {
    const app = await launch(R.APPLICATION_HUB);
    await app.press('Join a village center');
    expect(app.see('Locked · your group joins a center after the Branch Manager approves it')).toBe(true);
    app.expectRoute(R.APPLICATION_HUB);
    await app.press('Form your group');
    app.expectRoute(R.CREATE_GROUP);
    await app.back();
    app.expectRoute(R.APPLICATION_HUB);
    await app.unmount();
  });

  test('Centers list counts active and waiting groups against the target', async () => {
    const app = await launch(R.CENTERS);
    expect(app.see('Groups 2 active · 2 waiting · target 4 · 10 members')).toBe(true);
    expect(app.see('Groups 3 active · target 3 · 15 members')).toBe(true);
    await app.unmount();
  });
});

describe('Add members sheet on the demo groups', () => {
  test('keeps its pre-ticked mockup and adds the counter, select all, clear, and the Verified only filter', async () => {
    const app = await launch(R.GROUP, { group: 'durga' });
    await app.press('Add members');
    expect(app.see('7 of 10 max')).toBe(true); // 5 in the group + Anita and Lalti pre-ticked
    expect(app.see('Same household as Kamla Yadav')).toBe(true);
    await app.press('Select all eligible');
    expect(app.see('10 of 10 max')).toBe(true);
    await app.press('Clear all');
    expect(app.see('5 of 10 max')).toBe(true);
    await app.press('Verified only');
    expect(app.see('Babli Nishad')).toBe(false);
    expect(app.see('Sarita Devi')).toBe(true);
    await app.unmount();
  });
});
