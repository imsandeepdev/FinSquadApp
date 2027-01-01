import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppText, Card, ChipGroup, DocUploadSheet, StatusChip } from '../../../common/components';
import { useOpenFile } from '../../../common/utils/hooks/useOpenFile';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { ENDPOINTS } from '../../../reduxSaga/Config';
import { toUploadFile } from '../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { Phone, PhoneStatus } from '../../../reduxSaga/TypeRequest/branch';
import { useRead, useSave, useSaving } from '../../api';
import { agoWord, dateOf } from '../../data/time';
import { DocTile, Docs, Empty, Foot, Lines, List, Load, OnlyLook, Page, PersonRow, Reason, Title, Trail, layout, useCall } from '../../kit';
import { useStaffNav } from '../../nav';

const STATUSES: PhoneStatus[] = ['Pending', 'Approved', 'Rejected', 'Replaced'];
const TONE = { Pending: 'warning', Approved: 'success', Rejected: 'danger', Replaced: 'neutral' } as const;

/**
 * App phones (95 to 99): one phone for one person. A new phone is approved or refused, a lost one removed (logged out at once),
 * and a stopped login is allowed again. A no needs a reason: the person reads it. Nobody decides their own phone.
 */
export const Phones: React.FC = () => {
  const toast = useToast();
  const save = useSave();
  const call = useCall();
  const saving = useSaving('decidePhone', 'removePhone', 'unblockLogin');
  const [status, setStatus] = useState<PhoneStatus>('Pending');
  const [asking, setAsking] = useState<{ phone: Phone; what: 'refuse' | 'remove' } | null>(null);
  const read = useRead('fetchPhones', status);
  const after = (text: string) => ({ done: () => { setAsking(null); toast.show(text); read.reload(); }, refused: () => { setAsking(null); read.reload(); } });
  return (
    <Page title="App phones" sub="One phone for one person" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {phones => (
          <>
            <ChipGroup scroll compact value={status} onChange={v => setStatus(v as PhoneStatus)} options={STATUSES.map(s => ({ value: s, label: s, count: phones.counts[s] ?? 0 }))} />
            {phones.items.filter(p => p.status === status).map(p => (
              <Card key={p.id} style={layout.sheet}>
                <PersonRow name={p.agent.name} lines={[[p.agent.role, p.agent.staffId].filter(Boolean).join(', ')]} right={<StatusChip size="sm" keepCase tone={TONE[p.status]} label={p.status} />} chevron={false} />
                <Lines of={[
                  ['Phone', [p.device.name, p.device.platform].filter(Boolean).join(', ')], ['App', p.device.appVersion], ['Asked', p.requestedAt ? agoWord(p.requestedAt) : null],
                  ['Also used by', p.alsoUsedBy], ['Decided by', p.decidedBy], ['Reason', p.rejectReason],
                ]} />
                {p.status === 'Pending' ? (
                  <View style={layout.three}>
                    {p.agent.mobile ? <AppButton size="sm" variant="secondary" icon="phone" title="Call" containerStyle={layout.flex} onPress={() => call(p.agent.mobile!)} /> : null}
                    <AppButton size="sm" variant="secondary" title="Reject" containerStyle={layout.flex} disabled={saving} onPress={() => setAsking({ phone: p, what: 'refuse' })} />
                    <AppButton size="sm" variant="primary" icon="check" title="Approve" containerStyle={layout.flex} disabled={saving} onPress={() => save('decidePhone', { id: p.id, approve: true }, after('Phone approved'))} />
                  </View>
                ) : null}
                {p.status === 'Approved' ? <AppButton size="sm" variant="secondary" icon="lock" title="Remove this phone" disabled={saving} onPress={() => setAsking({ phone: p, what: 'remove' })} /> : null}
              </Card>
            ))}
            {!phones.items.some(p => p.status === status) ? <Empty good={status === 'Pending'}>{status === 'Pending' ? 'No phone waits for approval.' : 'No phone in this list.'}</Empty> : null}
            {phones.blocked.length > 0 ? (
              <>
                <Title right={phones.blocked.length}>Stopped logins</Title>
                <List>
                  {phones.blocked.map(b => (
                    <PersonRow
                      key={b.agent.id}
                      name={b.agent.name}
                      lines={[b.reason, b.until ? `Until ${dateOf(b.until)}` : 'Until it is allowed again']}
                      right={<AppButton size="sm" variant="secondary" title="Allow" disabled={saving} onPress={() => save('unblockLogin', b.agent.id, after(`${b.agent.name} can log in again`))} />}
                    />
                  ))}
                </List>
              </>
            ) : null}
            {asking ? (
              <Reason
                title={asking.what === 'refuse' ? 'Reject the phone' : 'Remove the phone'}
                text={asking.what === 'refuse' ? `${asking.phone.agent.name} reads the reason on that phone.` : `${asking.phone.agent.name} is logged out now and registers the next phone.`}
                button={asking.what === 'refuse' ? 'Reject' : 'Remove'}
                onClose={() => setAsking(null)}
                onSave={reason => (asking.what === 'refuse'
                  ? save('decidePhone', { id: asking.phone.id, approve: false, reason }, after('Phone rejected'))
                  : save('removePhone', { id: asking.phone.id, reason }, after('Phone removed')))}
              />
            ) : null}
          </>
        )}
      </Load>
    </Page>
  );
};

/** What the server takes as `docType` of 141. */
const DOC_TYPES = ['Aadhaar', 'PAN', 'Photo', 'Other'];

/** The onboarding of a new member of the staff (139 to 144): every document is opened before the step can be approved. */
export const StaffKycFile: React.FC<{ route: { params: { id: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const saving = useSaving('approveStaffKyc', 'rejectStaffKyc');
  const uploading = useSaving('uploadStaffDocument');
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [picking, setPicking] = useState(false);
  const { open: openFile, opening } = useOpenFile();
  const { id } = route.params;
  const [sheet, setSheet] = useState(false);
  const [seen, setSeen] = useState<number[]>([]);
  const read = useRead('fetchStaffKyc', id, k => k.employee.id === id);
  const docsRead = useRead('fetchStaffDocuments', id);
  const docs = docsRead.data?.items ?? [];
  const kyc = read.data;
  const all = docs.length > 0 && docs.every(d => seen.includes(d.id));
  const approval = !!kyc?.mine && kyc.currentStep?.task_kind !== 'Upload';
  const after = (text: string) => ({ done: () => { setSheet(false); toast.show(text); nav.back(); }, refused: () => { setSheet(false); read.reload(); } });
  const look = (docId: number, name: string) => {
    setSeen(x => [...new Set([...x, docId])]);
    openFile(ENDPOINTS.STAFF_KYC_FILE(id, docId), name);
  };
  return (
    <Page
      title={kyc?.employee.name ?? 'Staff KYC'}
      sub={kyc ? [kyc.employee.role, kyc.employee.code].filter(Boolean).join(', ') : undefined}
      call={kyc?.employee.mobile ?? undefined}
      onRefresh={read.reload}
      refreshing={read.loading && !!kyc}
      footer={approval ? (
        <Foot
          note={all ? null : `Open every document first, ${seen.length} of ${docs.length} seen`}
          actions={[{ label: 'Send back', variant: 'secondary', disabled: saving, onPress: () => setSheet(true) }, { label: 'Approve', icon: 'check', disabled: !all, loading: saving, onPress: () => save('approveStaffKyc', id, after('Staff KYC approved')) }]}
        />
      ) : undefined}>
      <Load detail read={read}>
        {k => (
          <>
            <Card><View style={layout.between}><AppText variant="sm" tone="muted">KYC</AppText><StatusChip keepCase tone={k.kycStatus === 'Verified' ? 'success' : 'warning'} label={k.kycStatus} /></View></Card>
            {k.rejectionReason ? <OnlyLook>{`Sent back: ${k.rejectionReason}`}</OnlyLook> : null}
            {/* The open step is this person's and is an upload (141): the photo completes it and it goes to the next person. */}
            {k.mine && k.currentStep?.task_kind === 'Upload' ? (
              <Card style={layout.sheet}>
                <AppText variant="body" bold>{k.currentStep.task_name}</AppText>
                <AppText variant="xs" tone="muted">Choose the document, then take its photo. JPG, PNG or PDF, up to 5 MB.</AppText>
                <ChipGroup scroll compact value={docType} onChange={setDocType} options={DOC_TYPES.map(t => ({ value: t, label: t }))} />
                <AppButton variant="primary" icon="camera" title={`Upload the ${docType}`} loading={uploading} disabled={uploading} onPress={() => setPicking(true)} />
              </Card>
            ) : null}
            <DocUploadSheet
              visible={picking}
              pdf
              docName={docType}
              onClose={() => setPicking(false)}
              onPicked={(_, asset) => {
                setPicking(false);
                save('uploadStaffDocument', { id, docType, file: toUploadFile(asset, `${docType}.jpg`) }, { done: () => { toast.show(`${docType} uploaded`); read.reload(); docsRead.reload(); }, refused: read.reload });
              }}
            />
            {!k.mine ? <OnlyLook>{`The open step is with ${k.currentStep?.approvers?.map(a => a.name).join(', ') || 'another person'}.`}</OnlyLook> : null}
            <Trail of={k.steps.map(s => [s.task_name, s.acted_by_name ? `${s.acted_by_name}${s.acted_at ? `, ${agoWord(s.acted_at)}` : ''}` : s.approvers?.map(a => a.name).join(', ') || 'Not yet', s.status === 'Approved'])} />
            <Title right={`${seen.length} of ${docs.length} seen`}>Documents</Title>
            {docs.length ? (
              <Docs>{docs.map(d => <DocTile key={d.id} icon={d.doc_type === 'Photo' ? 'user' : 'idcard'} name={d.doc_type} status={opening ? 'Opening' : seen.includes(d.id) ? 'Seen' : 'Tap to open'} tone={seen.includes(d.id) ? 'success' : 'warning'} onPress={() => look(d.id, d.file_name)} />)}</Docs>
            ) : <Empty>No document is uploaded yet.</Empty>}
            {sheet ? <Reason title="Send the KYC back" button="Send back" onClose={() => setSheet(false)} onSave={reason => save('rejectStaffKyc', { id, reason }, after('Staff KYC sent back'))} /> : null}
          </>
        )}
      </Load>
    </Page>
  );
};
