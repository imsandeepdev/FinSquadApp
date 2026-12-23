import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, ActionBarAction, AppTextInput, Callout, ScreenLayout, SectionCard } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fieldError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { missingDocuments } from '../../../../reduxSaga/Helper/common/documentHelper';
import { fieldRules } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { applicationLocked, creditCheckDone } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { CustomerFile, KycIdsBody } from '../../../../reduxSaga/TypeRequest/onboarding';
import DocumentList from '../../DocumentList';
import { PAN_RE, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { FormRow, formBody } from '../FormField';
import { useDirty } from '../hooks';
import MaskedInput from '../MaskedInput';
import { useApiError, useOnboarding, useOpenNext } from '../useOnboarding';
import { VOTER_RE, maskVoter } from './const';

/**
 * OTHER_KYC: Voter ID + PAN (API 14) and the onboarding documents (API 15). The document list and the PAN's level come from the
 * customer file. The credit check opens only when the server names CREDIT_CHECK; until then its hint says what is missing.
 */
const OtherKycScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, customerId, call } = useOnboarding();
  const panMessage = useAppSelector(s => s.onboarding.panMessage);
  const savedVoter = file?.otherKyc?.voterId ?? '';
  const savedPan = file?.otherKyc?.pan ?? file?.customer.pan ?? '';

  const [voter, setVoter] = useState(savedVoter);
  const [pan, setPan] = useState(savedPan);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  // What the server still asks for after a save (nextAction.hint), shown as sent.
  const [serverHint, setServerHint] = useState<string | null>(null);
  const { allowLeave } = useDiscardGuard(useDirty({ voter, pan }));

  if (!file || customerId === null) return <FileGate title="Other KYC & documents" />;

  const rules = fieldRules(file.fields);
  const locked = file.customer.locked.ids;
  // The PAN has its own lock (a missing one may still be added while no application is open); older answers only have `ids`.
  const panLocked = file.customer.locked.pan ?? locked;
  // A saved number may come back masked after the credit check: unchanged is fine.
  const voterOk = VOTER_RE.test(voter) || (!!savedVoter && voter === savedVoter);
  const panOk = !rules.shown('pan') || (pan ? pan === savedPan || PAN_RE.test(pan) : !rules.needed('pan'));
  const missing = [
    ...(voter ? [] : ['Voter ID']),
    ...(rules.needed('pan') && !pan ? ['PAN'] : []),
    ...missingDocuments(file.documents).map(d => d.name),
  ];
  const inputProblem = voter && !voterOk ? 'Enter a valid Voter ID to run the credit check' : pan && !panOk ? 'Fix the PAN or clear it' : '';
  const blocker = inputProblem || (missing.length ? `Still needed: ${missing.join(', ')}` : '');
  // The server's own words for what is still missing (nextAction.hint), as sent, before the app's list.
  const fileHint = file.nextAction?.screen === 'OTHER_KYC' ? file.nextAction.hint : null;

  // The credit check is done (opened again, e.g. for a rejected photo): nothing to run here.
  const checked = creditCheckDone(file) && !file.creditCheck?.expired;

  const goOn = (saved: CustomerFile) => {
    allowLeave();
    if (saved.nextAction?.screen === 'OTHER_KYC') {
      const hint = saved.nextAction.hint ?? 'Voter ID saved';
      setServerHint(hint);
      toast.show(hint, { tone: 'info' });
    } else openNext(saved);
  };

  // API 14 with only what changed, then the credit check when the server says it is next.
  const saveAndRun = () => {
    setServerError(null);
    const body: KycIdsBody = { ...(voter !== savedVoter ? { voterId: voter } : {}), ...(rules.shown('pan') && pan !== savedPan ? { pan } : {}) };
    if (!Object.keys(body).length) return goOn(file);
    dispatch(onboardingRequests.saveKycIds(body, {
      onSuccess: saved => {
        if (saved.panMessage) toast.show(saved.panMessage, { tone: 'warning' });
        goOn(saved);
      },
      onError: e => {
        setServerError(e);
        onApiError(e);
      },
    }));
  };

  const voterError = fieldError(serverError, 'voterId') || (voter.length === 10 && !voterOk ? 'This Voter ID is not valid. It is 3 letters, then 7 digits.' : '');
  const panError = fieldError(serverError, 'pan') || (pan.length === 10 && !panOk ? 'PAN is 5 letters, 4 digits, 1 letter.' : '');
  const action: ActionBarAction = checked
    ? { label: 'Back to application', onPress: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true }) }
    : { label: 'Run credit check', icon: 'gauge', disabled: !!blocker || call('uploadDocument').loading, loading: call('saveKycIds').loading, onPress: saveAndRun };

  return (
    <ScreenLayout
      title="Other KYC & documents"
      subtitle={stepSubtitle(file.customer.name)}
      footer={
        <ActionBar
          next={checked ? undefined : 'Credit check'}
          hint={checked ? undefined : inputProblem || serverHint || fileHint || blocker || 'Needs internet · bureau by Aadhaar reference and Voter ID'}
          actions={[action]}
        />
      }>
      <SectionCard title="KYC IDs" icon="idcard" bodyStyle={formBody}>
        <FormRow>
          <MaskedInput
            title="Voter ID (EPIC)"
            required
            placeholder="ABC1234567"
            autoCapitalize="characters"
            maxLength={10}
            locked={locked}
            value={voter}
            onChangeText={t => setVoter(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            mask={maskVoter}
            verified={voterOk}
            isError={!!voterError}
            errorMessage={voterError}
          />
          {rules.shown('pan') ? (
            <AppTextInput
              title="PAN"
              {...rules.label('pan')}
              placeholder="ABCDE1234F"
              autoCapitalize="characters"
              maxLength={10}
              locked={panLocked}
              value={pan}
              onChangeText={t => setPan(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              isError={!!panError}
              errorMessage={panError}
            />
          ) : null}
        </FormRow>
      </SectionCard>
      {panMessage ? <Callout tone="warning" icon="alert" title="PAN not verified" description={panMessage} /> : null}

      <DocumentList customerId={customerId} documents={file.documents} readOnly={applicationLocked(file)} onChanged={() => setServerHint(null)} />
    </ScreenLayout>
  );
};

export default OtherKycScreen;
