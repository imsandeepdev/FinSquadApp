import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppButton, AppTextInput, Callout, DocUploadSheet, ScreenLayout, SectionCard, StatusChip } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fieldError } from '../../../../reduxSaga/Helper/apiHelper';
import { documentSource, findDocument, nextRoute, toUploadFile } from '../../../../reduxSaga/Helper/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboardingSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { DocumentType } from '../../../../reduxSaga/TypeRequest/onboardingTypes';
import { PAN_RE, stepSubtitle } from '../const';
import FileGate from '../FileGate';
import { FormRow, formBody } from '../FormField';
import { useDirty } from '../hooks';
import MaskedInput from '../MaskedInput';
import { useApiError, useOnboarding } from '../useOnboarding';
import DocRow from './DocRow';
import { DOC_ICON, DOC_META, UPLOADABLE, VOTER_RE, maskVoter } from './const';

const uploadedMeta = (fileName?: string, at?: string) =>
  [fileName, at ? new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null]
    .filter(Boolean).join(' · ') || 'Uploaded';

/**
 * OTHER_KYC: Voter ID + PAN (API 14) and the document photos (API 15, one upload per photo; view with the
 * token; Remove = DELETE). The documents list and their status come from the customer file.
 */
const OtherKycScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, file, customerId, call } = useOnboarding();
  const panMessage = useAppSelector(s => s.onboarding.panMessage);

  const [voter, setVoter] = useState(file?.otherKyc?.voterId ?? '');
  const [pan, setPan] = useState(file?.otherKyc?.pan ?? file?.customer.pan ?? '');
  const [sheetDoc, setSheetDoc] = useState<DocumentType>('voterFront');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  // Uploads finished on this phone show the local photo at once (no second download).
  const [localUris, setLocalUris] = useState<Partial<Record<string, string>>>({});
  const { allowLeave } = useDiscardGuard(useDirty({ voter, pan }));

  if (!file || customerId === null) return <FileGate title="Other KYC & documents" />;

  const docs = file.documents;
  const voterOk = VOTER_RE.test(voter);
  // The saved PAN may come back masked after the credit check: unchanged is fine.
  const panOk = !pan || pan === (file?.otherKyc?.pan ?? file?.customer.pan ?? '') || PAN_RE.test(pan);
  const uploadable = docs.filter(d => d.status !== 'notNeeded');
  const uploaded = uploadable.filter(d => d.status === 'uploaded').length;
  const missingRequired = docs.filter(d => d.required && d.status !== 'uploaded');
  const saving = call('saveKycIds').loading;
  const uploading = call('uploadDocument').loading;
  const blocker = !voterOk
    ? 'Enter a valid Voter ID to run the credit check'
    : !panOk
      ? 'Fix the PAN or clear it'
      : missingRequired.length
        ? `Upload ${missingRequired.map(d => d.name).join(' and ')} to continue`
        : '';

  const nameOf = (type: string) => findDocument(file, type)?.name ?? type;
  const openSheet = (type: DocumentType) => {
    setSheetDoc(type);
    setSheetOpen(true);
  };
  const upload = (type: DocumentType, uri: string) => {
    dispatch(onboardingRequests.uploadDocument({ type, file: toUploadFile({ uri }, `${type}.jpg`) }, {
      onSuccess: () => {
        setLocalUris(u => ({ ...u, [type]: uri }));
        toast.show(`${nameOf(type)} uploaded`);
      },
      onError: onApiError,
    }));
  };
  const remove = (type: DocumentType) => {
    dispatch(onboardingRequests.deleteDocument(type, {
      onSuccess: () => {
        setLocalUris(u => ({ ...u, [type]: undefined }));
        toast.show(`${nameOf(type)} removed`, { tone: 'info' });
      },
      onError: onApiError,
    }));
  };

  // API 14 first (Voter ID and PAN), then the credit check when the server says it is next.
  const saveAndRun = () => {
    setServerError(null);
    // Unchanged PAN: leave the key out so the server keeps the saved one ('' clears it).
    const savedPan = file?.otherKyc?.pan ?? file?.customer.pan ?? '';
    dispatch(onboardingRequests.saveKycIds({ voterId: voter, ...(pan !== savedPan ? { pan } : {}) }, {
      onSuccess: saved => {
        allowLeave();
        if (saved.panMessage) toast.show(saved.panMessage, { tone: 'warning' });
        const next = nextRoute(saved);
        if (next === MFI_ROUTES.CREDIT_CHECK) navigation.replace(next);
        else toast.show(saved.nextAction?.hint ?? 'Voter ID saved', { tone: 'info' });
      },
      onError: e => (e.code === 'VALIDATION' && e.fields ? setServerError(e) : onApiError(e)),
    }));
  };

  const voterError = fieldError(serverError, 'voterId') || (voter.length === 10 && !voterOk ? 'This Voter ID is not valid. It is 3 letters, then 7 digits.' : '');
  const panError = fieldError(serverError, 'pan') || (pan.length === 10 && !panOk ? 'PAN is 5 letters, 4 digits, 1 letter.' : '');

  return (
    <ScreenLayout
      title="Other KYC & documents"
      subtitle={stepSubtitle(file.customer.name)}
      footer={
        <ActionBar
          next="Credit check"
          hint={blocker || 'Needs internet · bureau by Aadhaar reference and Voter ID'}
          actions={[{ label: 'Run credit check', icon: 'gauge', disabled: !!blocker || uploading, loading: saving, onPress: saveAndRun }]}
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
            locked={file.customer.locked.ids}
            value={voter}
            onChangeText={t => setVoter(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            mask={maskVoter}
            verified={voterOk}
            isError={!!voterError}
            errorMessage={voterError}
          />
          <AppTextInput
            title="PAN"
            optional
            placeholder="ABCDE1234F"
            autoCapitalize="characters"
            maxLength={10}
            locked={file.customer.locked.ids}
            value={pan}
            onChangeText={t => setPan(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            isError={!!panError}
            errorMessage={panError}
          />
        </FormRow>
      </SectionCard>
      {panMessage ? <Callout tone="warning" icon="alert" title="PAN not verified" description={panMessage} /> : null}

      <SectionCard title="Documents" icon="folder" titleStyle="bold" flush meta={`${uploaded} of ${uploadable.length} uploaded`}>
        {docs.map((doc, i) => {
          const type = doc.type as DocumentType;
          const done = doc.status === 'uploaded';
          const canUpload = UPLOADABLE.includes(type);
          return (
            <DocRow
              key={doc.type}
              divided={i > 0}
              icon={DOC_ICON[doc.type] ?? 'file'}
              name={doc.name}
              meta={done ? uploadedMeta(doc.fileName, doc.uploadedAt) : DOC_META[doc.type] ?? (doc.required ? 'Required' : 'Optional')}
              uri={done ? localUris[type] : undefined}
              source={done && !localUris[type] ? documentSource(customerId, type) : undefined}
              chip={
                done ? (
                  <StatusChip label="Uploaded" tone="success" icon="check" size="sm" />
                ) : doc.status === 'notNeeded' ? (
                  <StatusChip label="Not needed" icon="minus" size="sm" dashed />
                ) : undefined
              }
              onReplace={done && canUpload ? () => openSheet(type) : undefined}
              onRemove={done && canUpload ? () => remove(type) : undefined}
              action={
                doc.status === 'missing' && canUpload ? (
                  <AppButton title="Upload" icon="upload" variant="secondary" size="sm" loading={uploading && sheetDoc === type} onPress={() => openSheet(type)} />
                ) : undefined
              }
            />
          );
        })}
      </SectionCard>

      <DocUploadSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        docName={nameOf(sheetDoc)}
        onPicked={uri => upload(sheetDoc, uri)}
        onRemove={findDocument(file, sheetDoc)?.status === 'uploaded' ? () => remove(sheetDoc) : undefined}
      />
    </ScreenLayout>
  );
};

export default OtherKycScreen;
