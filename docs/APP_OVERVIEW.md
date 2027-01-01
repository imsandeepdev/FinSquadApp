# FinSquadApp (LoanSetu Agent) — code and flow overview

Written on 2026-12-25 from the code on branch `feature/newFlow`. It is a map for reading the code, not a spec.
The server contract is the backend's `AGENT_APP_API.md` / Swagger at `/mobile-docs`.

## 1. What the app is

A React Native 0.84 (React 19, TypeScript) app for the field staff of a microfinance (JLG, joint liability group) lender.
An agent takes a customer through a 10-stage loan journey, from onboarding to repayment.

Three roles, sent by the server in `user.role` and mapped by `roleFromUser` (`src/reduxSaga/Helper/auth/authHelper.ts`):
`FIELD_OFFICER` (default), `CREDIT_OFFICER`, `BRANCH_MANAGER`. Read with `useRole()`.

## 1a. Folders by role

| Folder | What |
| --- | --- |
| `src/agent/` | The field officer's app: `screens/` (the 10 stages), `routes.ts`, `BottomTabs/` |
| `src/staff/` | The staff of the branch (Branch Manager, Credit Manager, Operations, Collections, Compliance, Relationship Manager, Telecaller): `screens/`, `kit/` (their shared parts), `api.ts` (`useRead`, `useSave`, `useMenu`), `StaffTabs.tsx`, `routes.ts`, `nav.ts`, `session.ts`. Runs on the branch APIs (94 to 169; `screens/Registers` holds the read-only registers, leave cover and the setup list of 169) through `src/reduxSaga/*/branch`; the menu (API 94) decides Home, the bottom bar and the buttons, and is read again when the app comes to the front. No sample data in the app: the tests answer the APIs from `__tests__/helpers/branchAnswers.ts`. An agent who gets a line of the branch (Business leads) finds it in More |
| `src/common/` | Used by every role: `components/` (also the bottom bar, `TabBar`), `res/`, `utils/`, `screens/` (Splash, Login, Register) |
| `src/appNavigator/` | The one stack; it lists the common screens, then `agent/routes.ts` and `staff/routes.ts` |
| `src/reduxSaga/` | The one store for every role, in feature folders |

## 2. Start-up and navigation

```
index.js -> App.tsx
  Provider(store) > SafeAreaProvider > ThemeProvider > RoleProvider > ToastProvider > DialogProvider > KeyboardProvider
    AppNavigator (one stack, no headers, slide from right)
      Splash   -> restoreSession (saved token + GET /mobile/me)
                  valid session -> replace('MainApp'), else replace('Login')
      Login    -> Staff ID + password, on a phone the Branch Manager approved (Dec 25 spec); the server may ask for a password change first
      Register -> first use of a phone: Staff ID + Branch ID, password, OTP, then "Waiting for your Branch Manager" (79 to 82);
                  the same screen with mode 'forgot' is the forgotten password (84 to 86)
      MainApp  -> BottomTabs: Home · Customers · Centers · Collect · More
      Mfi*     -> every other screen, from MFI_SCREENS
```

| What | Where |
| --- | --- |
| Stack navigator | `src/appNavigator/index.tsx` |
| Screen registry and modal routes | `src/agent/routes.ts` (`MFI_SCREENS`, `MFI_MODAL_ROUTES`) |
| Route names | `src/common/utils/const/index.ts` (`NAVIGATE_NAME`, `MFI_ROUTES`) |
| Tab set | `src/agent/BottomTabs/index.tsx` |
| Jump to a tab from any screen | `goToTab(navigation, TABS.X)` in `src/agent/screens/const.ts` |
| Navigation outside React (session expiry) | `navigationRef` in `src/appNavigator/navigationService.ts` |

A 401 on any logged-in call (or `DEVICE_SESSION_REQUIRED`) dispatches `sessionExpired`: the token is cleared and the stack is reset to Login. When the branch or another phone ended the session (`DEVICE_CHANGED`, `PHONE_REMOVED`, `AGENT_BLOCKED`), Login shows the server's sentence until the next login.

The nine saves that may be sent again (5, 12 to 15, 18, 23, 33, 34) go through `Request/common/repeatSafe.ts`: one `Idempotency-Key` per record, the same key when the same record is retried, `{ repeated: true, id }` read as saved, and `X-Base-Version` on 12, 13, 14 and 18 (409 `VERSION_CONFLICT` asks the officer: keep mine or discard). There is no offline queue yet: a save without network still fails and stays on the form.

## 3. The 10 stages

Defined once in `src/agent/screens/const.ts` (`STAGES`, `STEP`, `stageProps`). The order of the list is the stage number.

| # | Key | Stage | Who | Screens (`src/agent/screens/...`) |
| --- | --- | --- | --- | --- |
| 1 | onboard | Customer onboarding | Field officer | `Onboarding/`: NewCustomer, Consent, AadhaarKyc, FaceMatch, PersonalDetails, Address, OtherKyc, CreditCheck, CustomerOnboarding (the customer's file) |
| 2 | income | Income assessment | Field officer | `Income/IncomeAssessment` |
| 3 | apply | Loan application | Customer | `Application/`: ApplicationHub, LoanApplication, AddCoApplicant |
| 4 | center | Center formation | Field officer | `Center/`: Centers, CenterForm, CenterDetail |
| 5 | group | Group formation | Group | `Group/`: CreateGroup, Group, GroupPledge, CgtSession, GrtRequest, GrtRequests, GrtConduct |
| 6 | confirm | Loan confirmation | Customer | `Confirmation/Kfs` |
| 7 | approval | Credit approval | Credit team | `Credit/`: ApplicationStatus, CreditReview, CreditDecision |
| 8 | predisb | Pre-disbursement | Operations | `PreDisbursement/`: PreDisbursement, RevisedKfs, Esign, Mandate, CoApplicant, CentreDeclaration |
| 9 | disburse | Disbursement | Finance | `Disbursement/`: Disbursement, Payouts |
| 10 | repay | Repayment | Field + customer | `Repayment/`: Collect, CenterMeeting, CloseMeeting, LoanAccount, Receipt, Overdue, Cash, RepeatLoan |

Shell screens (`Shell/`): Home, Customers, More, Profile, Worklist, SyncQueue, JourneyGuide, NoProduct.

Group rule: a group joins a center only after the group and every member are verified and the Branch Manager passed the GRT.
Center assignment is the last of the 8 group set-up steps.

### The server decides the next screen

Every save returns the customer file (`CustomerFile`), kept in `state.onboarding.file`. Its `nextAction.screen` names the next step.
`src/reduxSaga/Helper/onboarding/onboardingHelper.ts` turns that name into a route:

- `nextTarget(file)`: where to go after a save. A sent-back or declined application opens ApplicationStatus first.
- `targetForScreen(screen, file)`: a server screen name to a route with its params.
- `targetForError(error, file)`: where an error sends the agent back (`STEP_OUT_OF_ORDER`, `AADHAAR_MISMATCH`, `BUREAU_STALE`, `CONSENT_EXPIRED`, `REPEAT_LOAN`).

### Demo screens and API screens

Several screens exist twice. `index.tsx` picks one by route param:

- a numeric id (`groupId`, `centerId`, `loanId`, `customerId`) opens `Api*.tsx`, which talks to the server;
- an old demo param (`group`, `code`) opens `Demo*.tsx`, which uses `Microfinance/mock.ts`.

Find them with `find src/agent/screens -name 'Api*.tsx' -o -name 'Demo*.tsx'`.

## 4. Data layer: `src/reduxSaga/`

Redux Toolkit + redux-saga, no thunks. One folder per layer, one sub-folder per module.

| Layer | Holds |
| --- | --- |
| `Config/index.ts` | `BASE_URL`, timeouts, every endpoint (`ENDPOINTS`), the login token (Keychain), pending saves (`keepPending` / `loadPending`) |
| `TypeRequest/<module>` | Request and response types |
| `Request/<module>` | One function per API; all go through `Request/common/apiRequest.ts` |
| `Helper/<module>` | Pure functions: route mapping, error reading, dates, formatting |
| `Slice/<module>` | State, `<module>Actions` (reducers) and `<module>Requests` (saga triggers) |
| `Saga/<module>` | The call, the store update, the callbacks |
| `Store/index.ts` | The store, `useAppDispatch`, `useAppSelector` |

Modules: `auth`, `master` (lookups, PIN codes, consent texts), `onboarding`, `customers`, `loan` (income, application, confirmation),
`center`, `group`, `payout` (co-applicant, papers, declaration, payouts), `collect` (collections, payments, pay-off, meetings, cash, follow-up), `home`.

### One request, end to end

```
screen: dispatch(xRequests.doThing(payload, { onSuccess, onError }))
saga:   runApi(xActions, 'doThing', meta, body)
          apiStart('doThing')      -> state.x.status.doThing = { loading: true }
          body: call(api) + put(store update)
          apiSuccess / apiFail     -> status updated
          onSuccess(result) / onError(ApiError)
screen: callState(status, 'doThing') gives { loading, error }
```

- `apiAction` and `statusReducers`: `Slice/common/apiStatus.ts`. `runApi`: `Saga/common/apiSaga.ts`.
- `useAppDispatch` wraps the callbacks: they run only while the screen is still focused. Back pressed during a save does not navigate later.
- Screen hooks: `useOnboarding` (stage 1) and `useLoan`, `useCenterApi`, `useGroupApi`, `usePayoutApi`, `usePapers`, `useCollectApi` in `Microfinance/useStageApi.ts`.
- Errors are one shape, `ApiError` (`status`, `code`, `message`, `fields`, ...). `status === 0` means no answer (`NETWORK`, `TIMEOUT`).
- `apiRequest` rewrites `YYYY-MM-DD` inside server sentences to `DD/MM/YYYY`. Date fields are converted with `toApiDate` / `fromApiDate`.

### Money is never saved twice

`Saga/collect/common.ts` `saveOnce`: the payment or deposit body, with its `clientRef`, is written to the Keychain before it is sent.
It is removed only on a definite answer. With no answer, the same body is sent again ("check the last payment").
A new payment is refused while one is still open. Follow-ups (API 73) use the same pattern.

### Unsaved forms

`Microfinance/useFormDraft.ts` keeps a dirty form in secure storage and restores it after the app was closed.
Never pass Aadhaar, PAN, OTP, signatures or photos to it.

## 5. UI kit

- Components: `src/common/components/` (ScreenLayout, ScreenHeader, ActionBar, Card, AppText, AppButton, AppIcon, BottomSheet, StatusChip, SignaturePad, ...). Compose screens from these.
- Theme: `src/common/res/` (colors, tokens, responsiveSize) through `useTheme()`. Crimson light theme; the default is always light.
- Do not hard-code hex colours or `fontFamily`. Caps labels are `AppText variant="caps"`.
- Screen layout on disk: `<Area>/<Screen>/index.tsx` with `styles.ts` and `const.ts`; sub-parts in sub-folders.
- Providers (`src/common/utils/provider/`): theme, role, toast (`useToast`), dialog (confirm), keyboard, form focus.
- Motion helpers: `src/common/utils/motion`. Device info: `src/common/utils/device`. GPS: `src/common/utils/location.ts`. Push: `src/common/utils/pushToken.ts` (Firebase messaging).

## 6. Server and login

- `BASE_URL` is in `src/reduxSaga/Config/index.ts`. Today it points at the shared demo host; the LAN and localhost variants are commented above it.
- The demo host answers 403 until `DEMO_GATE_URL` is fetched once; `apiRequest` does that and retries.
- Test login and OTP: see `README.md`. Every OTP on the sandbox is `123456`.
- The token lives in memory and in the Keychain (service `loansetu.agent.session`), valid 30 days.

## 7. Tests

Jest, in `__tests__/`. `helpers/fakeApi.ts` is a stateful fake of the server; `helpers/flow.tsx` `launch(route, params, opts)` renders a real screen against it.

- Flow tests per area: `flow.auth`, `flow.stage1-4`, `flow.stage5-10`, `flow.money`, `flow.payoffMeetings`, `flow.dec23`, `flow.spine` (Home), ...
- Run with `npx jest --maxWorkers=3`. The full suite times out when the Mac is under load.
- One file: `npx jest __tests__/<file> --testTimeout=40000 --forceExit`.

## 8. Run and build

| Task | Command |
| --- | --- |
| iOS simulator | `npm run ios` |
| Android | `npm run android` |
| Metro only | `npm start` (after `npm install`: `npx react-native start --reset-cache`) |
| Pods | `cd ios && LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 bundle exec pod install` |
| HTML demo of the real app | `cd prototype && npm run build` |

`patches/` holds `patch-package` patches, applied on `npm install`.
