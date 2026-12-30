import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, ActionBarAction, AppTextInput, Callout, ScreenLayout, SectionCard } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { maskAadhaar } from '../../../../common/utils/format';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { missingDocuments } from '../../../../reduxSaga/Helper/common/documentHelper';
import { fieldRules } from '../../../../reduxSaga/Helper/common/fieldHelper';
import { applicationLocked, creditCheckDone } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { CustomerFile, KycIdsBody } from '../../../../reduxSaga/TypeRequest/onboarding';
import DocumentList from '../../DocumentList';
import { PAN_RE, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { FormRow, formBody } from '../FormField';
import { useDirty } from '../hooks';
import MaskedInput from '../MaskedInput';
import SaveError from '../SaveError';
import { useOnboarding, useOpenNext, useSaveErrors, useBaseVersion } from '../useOnboarding';
import { VOTER_RE, maskVoter } from './const';

/**
 * OTHER_KYC: Voter ID + PAN (API 14) and the onboarding documents (API 15). The document list and the levels of both IDs come from the
 * customer file. The credit check opens only when the server names CREDIT_CHECK; until then its hint says what is missing.
 */
const OtherKycScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const openNext = useOpenNext();
  const { dispatch, file, customerId, call } = useOnboarding();
  useBaseVersion(file, 'ids');
  const panMessage = useAppSelector(s => s.onboarding.panMessage);
  const savedVoter = file?.otherKyc?.voterId ?? '';
  const savedPan = file?.otherKyc?.pan ?? file?.customer.pan ?? '';

  const [voter, setVoter] = useState(savedVoter);
  const [pan, setPan] = useState(savedPan);
  const { fieldError: serverField, formError, clearErrors, dismiss, onError } = useSaveErrors({ voter, pan });
  // What the server still asks for after a save (nextAction.hint), shown as sent.
  const [serverHint, setServerHint] = useState<string | null>(null);
  const { allowLeave } = useDiscardGuard(useDirty({ voter, pan }));

  if (!file || customerId === null) return <FileGate title="KYC & Documents" />;

  const rules = fieldRules(file.fields);
  const locked = file.customer.locked.ids;
  // The PAN has its own lock (a missing one may still be added while no application is open); older answers only have `ids`.
  const panLocked = file.customer.locked.pan ?? locked;
  // A saved number may come back masked after the credit check: unchanged is fine.
  const voterOk = !rules.shown('voterId') || (voter ? VOTER_RE.test(voter) || voter === savedVoter : !rules.needed('voterId'));
  const panOk = !rules.shown('pan') || (pan ? pan === savedPan || PAN_RE.test(pan) : !rules.needed('pan'));
  const missing = [
    ...(rules.needed('voterId') && !voter ? ['Voter ID'] : []),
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
      const hint = saved.nextAction.hint ?? 'Saved';
      setServerHint(hint);
      toast.show(hint, { tone: 'info' });
    } else openNext(saved);
  };

  // API 14 with only what changed, then the credit check when the server says it is next.
  const saveAndRun = () => {
    clearErrors();
    const body: KycIdsBody = { ...(rules.shown('voterId') && voter !== savedVoter ? { voterId: voter } : {}), ...(rules.shown('pan') && pan !== savedPan ? { pan } : {}) };
    if (!Object.keys(body).length) return goOn(file);
    dispatch(onboardingRequests.saveKycIds(body, {
      onSuccess: saved => {
        if (saved.panMessage) toast.show(saved.panMessage, { tone: 'warning' });
        goOn(saved);
      },
      onError: onError(body),
    }));
  };

  const voterError = serverField('voterId') || (voter.length === 10 && !voterOk ? 'This Voter ID is not valid. It is 3 letters, then 7 digits.' : '');
  const panError = serverField('pan') || (pan.length === 10 && !panOk ? 'PAN is 5 letters, 4 digits, 1 letter.' : '');
  const action: ActionBarAction = checked
    ? { label: 'Back to application', onPress: () => navigation.navigate(MFI_ROUTES.APPLICATION_HUB, undefined, { pop: true }) }
    : { label: 'Run credit check', icon: 'gauge', disabled: !!blocker || call('uploadDocument').loading, loading: call('saveKycIds').loading, onPress: saveAndRun };

  return (
    <ScreenLayout
      title="KYC & Documents"
      subtitle={stepSubtitle(file.customer.name)}
      footer={
        <ActionBar
          next={checked ? undefined : 'Credit check'}
          hint={checked ? undefined : formError ? <SaveError error={formError} onClose={dismiss} /> : inputProblem || serverHint || fileHint || blocker || (rules.shown('voterId') ? 'Needs internet · bureau by Aadhaar reference and Voter ID' : 'Needs internet · bureau by Aadhaar reference')}
          actions={[action]}
        />
      }>
      <SectionCard title="KYC IDs" icon="idcard" bodyStyle={formBody}>
        {file.aadhaar?.aadhaarLast4 ? <AppTextInput title="Aadhaar · verified" locked verified value={maskAadhaar(file.aadhaar.aadhaarLast4)} /> : null}
        <FormRow>
          {rules.shown('voterId') ? (
          <MaskedInput
            title="Voter ID (EPIC)"
            {...rules.label('voterId')}
            placeholder="ABC1234567"
            autoCapitalize="characters"
            maxLength={10}
            locked={locked}
            value={voter}
            onChangeText={t => setVoter(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            mask={maskVoter}
            verified={!!voter && voterOk}
            isError={!!voterError}
            errorMessage={voterError}
          />
          ) : null}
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
