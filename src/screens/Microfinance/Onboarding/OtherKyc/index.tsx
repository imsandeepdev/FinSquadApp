import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AppButton, AppTextInput, DocUploadSheet, ScreenLayout, SectionCard, StatusChip } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useToast } from '../../../../utils/provider/toastProvider';
import { CUSTOMER, PAN_RE, stepSubtitle } from '../const';
import { FormRow, formBody } from '../FormField';
import { useDirty } from '../hooks';
import MaskedInput from '../MaskedInput';
import DocRow from './DocRow';
import { DEFAULTS, DOCS, DocId, INITIAL_STATUS, VOTER_RE, maskVoter } from './const';

const OtherKycScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();

  const [voter, setVoter] = useState(DEFAULTS.voter);
  const [pan, setPan] = useState(DEFAULTS.pan);
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [uris, setUris] = useState<Partial<Record<DocId, string>>>({});
  const [sheetDoc, setSheetDoc] = useState<DocId>('voterFront');
  const [sheetOpen, setSheetOpen] = useState(false);
  const { allowLeave } = useDiscardGuard(useDirty({ voter, pan, status, uris }));

  const voterOk = VOTER_RE.test(voter);
  const panOk = !pan || PAN_RE.test(pan);
  const uploadable = DOCS.filter(d => status[d.id] !== 'notNeeded');
  const uploaded = uploadable.filter(d => status[d.id] === 'uploaded').length;
  const missingRequired = DOCS.filter(d => d.required && status[d.id] !== 'uploaded');
  const blocker = !voterOk
    ? 'Enter a valid Voter ID to run the credit check'
    : !panOk
      ? 'Fix the PAN or clear it'
      : missingRequired.length
        ? `Upload ${missingRequired.map(d => d.name).join(' and ')} to continue`
        : '';

  const runCheck = () => {
    allowLeave();
    navigation.navigate(MFI_ROUTES.CREDIT_CHECK);
  };
  const nameOf = (id: DocId) => DOCS.find(d => d.id === id)!.name;
  const openSheet = (id: DocId) => {
    setSheetDoc(id);
    setSheetOpen(true);
  };
  const upload = (id: DocId, uri: string) => {
    setStatus(st => ({ ...st, [id]: 'uploaded' }));
    setUris(u => ({ ...u, [id]: uri }));
    toast.show(`${nameOf(id)} uploaded`);
  };
  const remove = (id: DocId) => {
    setStatus(st => ({ ...st, [id]: 'missing' }));
    setUris(u => ({ ...u, [id]: undefined }));
    toast.show(`${nameOf(id)} removed`, { tone: 'info' });
  };

  return (
    <ScreenLayout
      title="Other KYC & documents"
      subtitle={stepSubtitle(CUSTOMER.name)}
      footer={
        <ActionBar
          next="Credit check"
          hint={blocker || 'Needs internet · bureau by Aadhaar reference and Voter ID'}
          actions={[{ label: 'Run credit check', icon: 'gauge', disabled: !!blocker, onPress: runCheck }]}
        />
      }>
      <SectionCard title="KYC IDs" icon="idcard" bodyStyle={formBody}>
        <FormRow>
          <MaskedInput
            title="Voter ID (EPIC)"
            required
            autoCapitalize="characters"
            maxLength={10}
            value={voter}
            onChangeText={t => setVoter(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            mask={maskVoter}
            verified={voterOk}
            isError={voter.length === 10 && !voterOk}
            errorMessage="This Voter ID is not valid. It is 3 letters, then 7 digits."
          />
          <AppTextInput
            title="PAN"
            optional
            placeholder="ABCDE1234F"
            autoCapitalize="characters"
            maxLength={10}
            value={pan}
            onChangeText={t => setPan(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            isError={pan.length === 10 && !panOk}
            errorMessage="PAN is 5 letters, 4 digits, 1 letter."
          />
        </FormRow>
      </SectionCard>

      <SectionCard title="Documents" icon="folder" titleStyle="bold" flush meta={`${uploaded} of ${uploadable.length} uploaded`}>
        {DOCS.map((doc, i) => {
          const st = status[doc.id];
          const done = st === 'uploaded';
          return (
            <DocRow
              key={doc.id}
              divided={i > 0}
              icon={doc.icon}
              name={doc.name}
              meta={done ? (uris[doc.id] ? 'Added just now' : doc.uploadedMeta ?? doc.meta) : doc.meta}
              uri={uris[doc.id]}
              chip={
                done ? (
                  <StatusChip label="Uploaded" tone="success" icon="check" size="sm" />
                ) : st === 'notNeeded' ? (
                  <StatusChip label="Not needed" icon="minus" size="sm" dashed />
                ) : undefined
              }
              onReplace={done ? () => openSheet(doc.id) : undefined}
              onRemove={done ? () => remove(doc.id) : undefined}
              action={
                st === 'missing' ? (
                  <AppButton title="Upload" icon="upload" variant="secondary" size="sm" onPress={() => openSheet(doc.id)} />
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
        onRemove={status[sheetDoc] === 'uploaded' ? () => remove(sheetDoc) : undefined}
      />
    </ScreenLayout>
  );
};

export default OtherKycScreen;
