import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, AppDatePicker, AppDropdown, AppTextInput, Callout, NextStepCard, ScreenLayout, SectionCard } from '../../../../common/components';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { apiDateToDate, fromApiDate, toApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { cgtMode } from '../../../../reduxSaga/Helper/group/groupHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/group/groupSlice';
import { stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';

/** 08:00 to 18:00 on the hour: value "11:00". */
const TIMES = Array.from({ length: 11 }, (_, i) => {
  const h = 8 + i;
  return { value: `${String(h).padStart(2, '0')}:00`, label: `${String(h % 12 || 12).padStart(2, '0')}:00 ${h < 12 ? 'AM' : 'PM'}` };
});

/**
 * Ask the Branch Manager for the GRT (route param `groupId`): POST /groups/:id/grt-request (35), after CGT 3 and every
 * pledge signed, on a date from today to 15 days after CGT 3. The Branch Manager schedules and holds it on the web panel.
 */
const ApiGrtRequest = () => {
  const navigation = useNavigation<any>();
  const groupId: number = useRoute<any>().params?.groupId;
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, file, group: state, call } = useGroupApi();
  const g = state.group?.id === groupId ? state.group : null;
  const [date, setDate] = useState('');
  const [time, setTime] = useState('11:00');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!g) dispatch(groupRequests.fetchGroup(groupId));
  }, [dispatch, g, groupId]);

  if (!g) {
    const read = call('fetchGroup');
    return <FileGate title="Request GRT" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the group" onRetry={() => dispatch(groupRequests.fetchGroup(groupId))} />;
  }

  // Only what the panel requires holds the request back (29 `cgt.mode`, `pledge.mode`).
  const notReady = cgtMode(g) === 'REQUIRED' && g.cgt.done < 3 ? `Finish CGT ${g.cgt.done + 1} first` : (g.pledge.mode ?? 'REQUIRED') === 'REQUIRED' && g.pledge.signed < g.pledge.total ? 'Every member must sign the pledge first' : undefined;
  const send = () =>
    dispatch(
      groupRequests.requestGrt(
        { proposedDate: toApiDate(date), proposedTime: time, ...(notes.trim() ? { notes: notes.trim() } : {}) },
        {
          onSuccess: () => {
            toast.show('GRT requested · the Branch Manager will schedule it');
            navigation.goBack();
          },
          onError: onApiError,
        },
      ),
    );

  // Opened from the center with no customer of this group: no onboarding step strip.
  const isMember = !!file && g.members.some(m => m.customerId === file.customer.id);
  return (
    <ScreenLayout
      title="Request GRT"
      subtitle={`${isMember ? `Step ${STEP.group} of 10 · ` : ''}${g.name}`}
      stage={isMember ? stageProps(STEP.group) : undefined}
      footer={
        <ActionBar
          hint={notReady ?? (!date ? 'Choose the proposed date' : undefined)}
          actions={[{ label: 'Send to Branch Manager', icon: 'send', disabled: !!notReady || !date, loading: call('requestGrt').loading, onPress: send }]}
        />
      }>
      <NextStepCard title="Propose the GRT date" description={`The Branch Manager tests the group${g.cgt.grtDueBy ? ` by ${fromApiDate(g.cgt.grtDueBy)}` : ''}. After a failed GRT, ask again 7 days later (2 tries).`} />
      {notReady ? <Callout tone="warning" icon="alert" description={notReady} /> : null}
      <SectionCard title="Proposed slot" icon="calendar">
        <AppDatePicker title="Date *" value={date} minDate={new Date()} maxDate={apiDateToDate(g.cgt.grtDueBy)} onChange={setDate} />
        <AppDropdown title="Time *" sheetTitle="Time" value={time} options={TIMES} onSelect={setTime} />
        <AppTextInput title="Notes" optional value={notes} onChangeText={setNotes} multiline />
      </SectionCard>
    </ScreenLayout>
  );
};

export default ApiGrtRequest;
