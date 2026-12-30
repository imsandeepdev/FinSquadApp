import React, { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, AppTextInput, Card, NextStepCard, ScreenLayout, SectionCard, StatusChip,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { stageProps, STEP } from '../../const';
import { CGT_SESSIONS, DURGA, stepLine } from '../const';
import { completeCgt, getCreatedGroup } from '../groupStore';
import { ATTENDEES, NOTE, SESSION, TOPICS, TOPICS_COVERED, clock } from './const';
import { getStyles } from './styles';

/**
 * Route params (optional): `no`, the session number, and `group`, the id of a group made on the phone (otherwise the group is Durga JLG-3).
 * Without them this is the mockup: Durga JLG-3 in CGT 2, 38 minutes in. Any other `no` opens a fresh session with everyone present;
 * a finished session of a group made on the phone is saved to the store (all present = counted, absentees = run it again).
 */
const CgtSessionScreen = () => {
  const navigation = useNavigation<any>();
  const params = useRoute<any>().params ?? {};
  const made = getCreatedGroup(params.group);
  const groupName = made?.name ?? DURGA.name;
  const attendees = made ? made.members.map(m => ({ name: m.name, present: true })) : ATTENDEES;
  const no: number = params.no ?? (made ? made.cgtDone + 1 : SESSION.no);
  const demo = !made && no === SESSION.no;
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [seconds, setSeconds] = useState(demo ? SESSION.elapsedAtOpen : 0);
  const [topics, setTopics] = useState<string[]>(demo ? TOPICS_COVERED : []);
  const [present, setPresent] = useState(attendees.filter(a => !demo || a.present).map(a => a.name));
  const [note, setNote] = useState(demo ? NOTE : '');
  const [photo, setPhoto] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setSeconds(t => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const toggleTopic = (id: string) =>
    setTopics(cur => (cur.includes(id) ? cur.filter(t => t !== id) : [...cur, id]));
  const togglePresent = (name: string) =>
    setPresent(cur => (cur.includes(name) ? cur.filter(n => n !== name) : [...cur, name]));
  const absent = attendees.length - present.length;
  const takePhoto = () => {
    setPhoto(true);
    toast.show('Group photo captured (demo)');
  };
  // Everyone present counts the session as done; with absentees it is Incomplete and has to be run again.
  const endSession = () => {
    toast.show(absent ? `CGT ${no} saved as Incomplete · run it again` : `CGT ${no} saved`, { tone: absent ? 'warning' : 'success' });
    if (made && !absent) completeCgt(made.id, no);
    const group = made?.id ?? 'durga';
    navigation.popTo(MFI_ROUTES.GROUP, absent ? { group } : { group, cgtDone: no }, { merge: true });
  };

  return (
    <ScreenLayout
      title={`CGT ${no} of ${CGT_SESSIONS}`}
      subtitle={stepLine(groupName)}
      stage={stageProps(STEP.group)}
      footer={
        <ActionBar
          next={`Back to ${groupName}`}
          hint={
            absent > 0 ? (
              <View style={s.hint}>
                <AppIcon name="alert" size={16} color={themeColor.tone.warning.fg} />
                <AppText variant="xs" bold tone="warning">
                  {absent} absent → this session will be Incomplete
                </AppText>
              </View>
            ) : (
              'Everyone present · this session will be Complete'
            )
          }
          actions={[
            { label: photo ? 'Photo ✓' : 'Group photo', icon: 'camera', onPress: takePhoto },
            { label: 'End session', onPress: endSession },
          ]}
        />
      }>
      <NextStepCard
        title={`Run training session CGT ${no}`}
        description="CGT = Continuous Group Training. Cover each topic with the whole group, mark who is present, then end the session."
        progress={{ done: topics.length, total: TOPICS.length, label: `${topics.length} of ${TOPICS.length} topics covered · ${present.length} of ${attendees.length} present` }}
      />
      <Card>
        <View style={s.timerRow}>
          <View style={s.timerTile}>
            <AppIcon name="timer" size={22} color={themeColor.tone.info.fg} />
          </View>
          <View style={s.timerText}>
            <AppText variant="h" num style={s.timer}>{clock(seconds)}</AppText>
            <AppText variant="xs" tone="muted">
              Started {SESSION.startedAt} · at least {SESSION.minMinutes} minutes
            </AppText>
          </View>
          <StatusChip label="In session" tone="info" icon="activity" size="sm" />
        </View>
      </Card>

      <SectionCard
        title={`Topics · CGT ${no}`}
        icon="clipboard"
        titleStyle="bold"
        meta={`${topics.length} of ${TOPICS.length}`}>
        <View style={s.topics}>
          {TOPICS.map(t => {
            const on = topics.includes(t.id);
            return (
              <Pressable key={t.id} style={s.topic} onPress={() => toggleTopic(t.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                <View style={[s.box, on ? s.boxOn : s.boxOff]}>
                  {on ? <AppIcon name="check" size={14} color={themeColor.white} strokeWidth={3} /> : null}
                </View>
                <AppText variant="xs" tone={on ? 'default' : 'muted'} style={s.topicLabel}>{t.label}</AppText>
              </Pressable>
            );
          })}
        </View>
      </SectionCard>

      <SectionCard title="Attendance" icon="users" titleStyle="bold" meta={`${present.length} of ${attendees.length} present`} flush>
        {attendees.map((a, i) => {
          const on = present.includes(a.name);
          return (
            <View key={a.name} style={[s.attendee, i > 0 && s.attendeeDivider]}>
              <AppText variant="sm" style={s.attendeeName}>{a.name}</AppText>
              {on ? null : <AppText variant="xs" bold tone="danger">Absent</AppText>}
              <Switch
                value={on}
                onValueChange={() => togglePresent(a.name)}
                trackColor={{ false: themeColor.borderStrong, true: themeColor.primaryLightText }}
                thumbColor={themeColor.white}
                accessibilityLabel={`${a.name} present`}
              />
            </View>
          );
        })}
      </SectionCard>

      <AppTextInput title="Notes" optional multiline value={note} onChangeText={setNote} />
    </ScreenLayout>
  );
};

export default CgtSessionScreen;
