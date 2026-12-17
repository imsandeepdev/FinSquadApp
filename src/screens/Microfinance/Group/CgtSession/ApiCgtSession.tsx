import React, { useEffect, useRef, useState } from 'react';
import { Switch, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, AppText, AppTextInput, Callout, Card, ListRow, NextStepCard, ScreenLayout, SectionCard, StatusChip } from '../../../../components';
import { useToast } from '../../../../utils/provider/toastProvider';
import { getLocation } from '../../../../utils/location';
import { isSessionError } from '../../../../reduxSaga/Helper/apiHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/groupSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest';
import { stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * One CGT session of a server group (route param `groupId`): the timer starts when the screen opens; topics, attendance,
 * notes; "Finish session" takes a GPS fix and sends POST /groups/:id/cgt (34). At least `cgt.minMinutes`, within 1 km of the
 * center, one a day. Done only with everyone present and every topic covered (else Incomplete: hold it again).
 */
const ApiCgtSession = () => {
  const navigation = useNavigation<any>();
  const groupId: number = useRoute<any>().params?.groupId;
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, group: state, call } = useGroupApi();
  const g = state.group?.id === groupId ? state.group : null;
  const startedAt = useRef(new Date()).current;
  const [seconds, setSeconds] = useState(0);
  const [topics, setTopics] = useState<string[]>([]);
  const [absent, setAbsent] = useState<number[]>([]);
  const [notes, setNotes] = useState('');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!g) dispatch(groupRequests.fetchGroup(groupId));
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.getTime()) / 1000)), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!g) {
    const read = call('fetchGroup');
    return <FileGate title="CGT session" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the group" onRetry={() => dispatch(groupRequests.fetchGroup(groupId))} />;
  }

  const minSeconds = (g.cgt.minMinutes || 45) * 60;
  const short = seconds < minSeconds;
  const sessionNo = g.cgt.next;

  const finish = async () => {
    setError(null);
    setLocating(true);
    let fix;
    try {
      fix = await getLocation();
    } catch (e) {
      setLocating(false);
      setError((e as Error).message);
      return;
    }
    setLocating(false);
    dispatch(
      groupRequests.recordCgt(
        {
          startedAt: startedAt.toISOString(),
          endedAt: new Date().toISOString(),
          topics,
          attendance: g.members.map(m => ({ customerId: m.customerId, present: !absent.includes(m.customerId) })),
          latitude: fix.latitude,
          longitude: fix.longitude,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
        {
          onSuccess: res => {
            toast.show(res.session?.message ?? `CGT ${res.session?.sessionNo ?? sessionNo} recorded`, {
              tone: res.session?.status === 'Done' && !res.session.restarted ? 'success' : 'warning',
            });
            navigation.goBack();
          },
          onError: (e: ApiError) => {
            if (isSessionError(e)) return;
            setError(e.message);
            onApiError(e);
          },
        },
      ),
    );
  };

  if (!sessionNo) {
    return (
      <ScreenLayout title="CGT" subtitle={g.name}>
        <Callout tone="success" icon="checkCircle" title="All three CGT sessions are done" description={g.cgt.grtDueBy ? `Request the GRT by ${g.cgt.grtDueBy}.` : undefined} />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout
      title={`CGT ${sessionNo} of 3`}
      subtitle={`Step ${STEP.group} of 10 · ${g.name}`}
      stage={stageProps(STEP.group)}
      footer={
        <ActionBar
          hint={short ? `At least ${g.cgt.minMinutes} minutes · ${clock(seconds)} so far` : `Session ${clock(seconds)}`}
          actions={[{ label: 'Finish session', icon: 'check', disabled: short, loading: locating || call('recordCgt').loading, onPress: finish }]}
        />
      }>
      <NextStepCard title="Train the group" description="Cover every topic with every member present. The GPS is taken when you finish: stay at the center." />
      <Card>
        <AppText variant="display" num>{clock(seconds)}</AppText>
        <AppText variant="xs" tone="muted">{`Started ${startedAt.toLocaleTimeString()} · minimum ${g.cgt.minMinutes} min`}</AppText>
      </Card>
      {error ? <Callout tone="danger" icon="alert" description={error} /> : null}
      <SectionCard title={`Topics · ${topics.length} of ${g.cgt.topics.length}`} icon="clipboard" flush>
        {g.cgt.topics.map((t, i) => {
          const on = topics.includes(t.code);
          return (
            <ListRow
              key={t.code}
              divider={i > 0}
              title={t.label}
              right={<Switch value={on} onValueChange={() => setTopics(cur => (on ? cur.filter(x => x !== t.code) : [...cur, t.code]))} />}
            />
          );
        })}
      </SectionCard>
      <SectionCard title={`Attendance · ${g.members.length - absent.length} of ${g.members.length}`} icon="users" flush>
        {g.members.map((m, i) => {
          const present = !absent.includes(m.customerId);
          return (
            <ListRow
              key={m.customerId}
              divider={i > 0}
              title={m.name}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <StatusChip label={present ? 'Present' : 'Absent'} tone={present ? 'success' : 'danger'} size="sm" />
                  <Switch value={present} onValueChange={() => setAbsent(cur => (present ? [...cur, m.customerId] : cur.filter(x => x !== m.customerId)))} />
                </View>
              }
            />
          );
        })}
      </SectionCard>
      <AppTextInput title="Notes" optional value={notes} onChangeText={setNotes} multiline />
    </ScreenLayout>
  );
};

export default ApiCgtSession;
