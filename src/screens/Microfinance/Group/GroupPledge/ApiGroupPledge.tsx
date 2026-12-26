import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppText, Card, ListRow, NextStepCard, ScreenLayout, SegmentedControl, SignatureSheet, StatusChip,
} from '../../../../components';
import { SignatureResult } from '../../../../components/SignatureSheet';
import { useToast } from '../../../../utils/provider/toastProvider';
import { groupRequests } from '../../../../reduxSaga/Slice/group/groupSlice';
import { GroupMember } from '../../../../reduxSaga/TypeRequest/group/groupTypes';
import { WITNESS_LABELS, padSignature } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';

/**
 * Joint-liability pledge of a server group (route param `groupId`): the text from the group view (29) in English or Hindi,
 * one pad signature per member with POST /groups/:id/pledge (33). Signing again replaces; THUMB needs a witness.
 */
const ApiGroupPledge = () => {
  const navigation = useNavigation<any>();
  const groupId: number = useRoute<any>().params?.groupId;
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, file, group: state, call } = useGroupApi();
  const g = state.group?.id === groupId ? state.group : null;
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [signing, setSigning] = useState<GroupMember | null>(null);

  useEffect(() => {
    if (!g) dispatch(groupRequests.fetchGroup(groupId));
  }, [dispatch, g, groupId]);

  if (!g) {
    const read = call('fetchGroup');
    return <FileGate title="Group pledge" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the group" onRetry={() => dispatch(groupRequests.fetchGroup(groupId))} />;
  }

  const next = g.members.find(m => !m.pledgeSigned);
  const done = !next && g.members.length > 0;

  const signed = (r: SignatureResult) => {
    const who = signing;
    setSigning(null);
    if (!who) return;
    const pad = padSignature(r);
    if (!pad) {
      toast.show('Could not read the signature. Sign again.', { tone: 'danger' });
      return;
    }
    dispatch(
      groupRequests.signPledge(
        { customerId: who.customerId, ...pad },
        {
          onSuccess: res => toast.show(res.pledge.signed === res.pledge.total ? `All ${res.pledge.total} members signed` : `${who.name} signed`),
          onError: onApiError,
        },
      ),
    );
  };

  // Opened from the center with no customer of this group: no onboarding step strip.
  const isMember = !!file && g.members.some(m => m.customerId === file.customer.id);
  return (
    <ScreenLayout
      title="Group pledge"
      subtitle={`${isMember ? `Step ${STEP.group} of 10 · ` : ''}${g.name} · ${g.pledge.signed} of ${g.pledge.total} signed`}
      stage={isMember ? stageProps(STEP.group) : undefined}
      footer={
        <ActionBar
          actions={
            done
              ? [{ label: 'Back to the group', onPress: () => navigation.goBack() }]
              : [{ label: `Sign · ${next?.name ?? ''}`, icon: 'pen', loading: call('signPledge').loading, onPress: () => next && setSigning(next) }]
          }
          hint={done ? 'Every member signed' : 'Each member signs after hearing the pledge'}
        />
      }>
      <NextStepCard
        title={done ? 'Pledge signed' : 'Read the pledge aloud, then each member signs'}
        description="Every member agrees to repay for the others if one cannot."
      />
      <SegmentedControl options={[{ label: 'English', value: 'en' }, { label: 'हिंदी', value: 'hi' }]} value={language} onChange={v => setLanguage(v as 'en' | 'hi')} />
      <Card>
        <AppText variant="body">{g.pledge.text[language] || g.pledge.text.en}</AppText>
        <AppText variant="xs" tone="muted">{`Pledge ${g.pledge.version}`}</AppText>
      </Card>
      <Card padded={false}>
        {g.members.map((m, i) => (
          <ListRow
            key={m.customerId}
            divider={i > 0}
            title={m.name}
            subtitle={m.role}
            right={
              m.pledgeSigned ? (
                <StatusChip label="Signed" tone="success" icon="check" size="sm" />
              ) : (
                <AppButton variant="tonal" size="sm" icon="pen" title="Sign" onPress={() => setSigning(m)} />
              )
            }
          />
        ))}
      </Card>
      <SignatureSheet
        visible={!!signing}
        onClose={() => setSigning(null)}
        title={`Pledge · ${signing?.name ?? ''}`}
        meta={g.pledge.version}
        witnessOptions={WITNESS_LABELS}
        onDone={signed}
      />
    </ScreenLayout>
  );
};

export default ApiGroupPledge;
