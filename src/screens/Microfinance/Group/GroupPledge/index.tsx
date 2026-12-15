import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppText, Card, NextStepCard, PhotoTile, ScreenLayout, SegmentedControl, SignatureSheet, StatusChip, SuccessBurst,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { stageProps, STEP } from '../../const';
import { GROUPS, groupKey, stepLine } from '../const';
import { getCreatedGroup, signPledge, useCreatedGroups } from '../groupStore';
import IconLine from '../IconLine';
import MemberRow from '../MemberRow';
import { LANGUAGES, PLEDGE_POINTS, PLEDGE_TAGS, SIGNED_BY_GROUP, SIGNED_NOW } from './const';
import { getStyles } from './styles';

/** Route params (optional): `group` ('laxmi' default | 'durga' | the id of a group made on the phone), `pledge: 'done'` when the group already signed. */
const GroupPledgeScreen = () => {
  const navigation = useNavigation<any>();
  const params = useRoute<any>().params ?? {};
  const key = groupKey(params.group);
  useCreatedGroups();
  const made = getCreatedGroup(params.group); // a group made on the phone keeps who signed in the store
  const group = made ?? GROUPS[key];
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [language, setLanguage] = useState('en');
  const [reading, setReading] = useState(false);
  const [demoSigned, setSignedAt] = useState(() =>
    params.pledge === 'done' ? Object.fromEntries(group.members.map(m => [m.name, SIGNED_NOW])) : SIGNED_BY_GROUP[key],
  );
  const signedAt: Record<string, string> = made
    ? Object.fromEntries(made.members.filter(m => m.signed).map(m => [m.name, SIGNED_NOW]))
    : demoSigned;
  const [signing, setSigning] = useState<string | null>(null);
  const [photo, setPhoto] = useState(false);

  const members = group.members;
  const signedCount = members.filter(m => signedAt[m.name]).length;
  const next = members.find(m => !signedAt[m.name]);

  const pickLanguage = (v: string) => {
    setLanguage(v);
    if (v === 'hi') toast.show('Hindi pledge text is not added yet · English shown', { tone: 'info' });
  };
  const toggleReading = () => {
    if (!reading) toast.show('Reading the pledge aloud (demo)', { tone: 'info', icon: 'volume' });
    setReading(r => !r);
  };
  const takePhoto = () => {
    setPhoto(true);
    toast.show('Group photo saved (demo)');
  };
  const signed = () => {
    if (!signing) return;
    if (made) signPledge(made.id, made.members.find(m => m.name === signing)?.appId);
    else setSignedAt(cur => ({ ...cur, [signing]: SIGNED_NOW }));
    if (members.every(m => m.name === signing || signedAt[m.name])) toast.show(`All ${members.length} members signed`);
    setSigning(null);
  };

  return (
    <ScreenLayout
      title="Group pledge"
      subtitle={stepLine(group.name)}
      stage={stageProps(STEP.group)}
      footer={
        <ActionBar
          next={next ? undefined : 'Group formation · request the GRT'}
          hint={
            <AppText variant="xs" tone="muted" style={s.hint}>
              <AppText variant="xs" bold num style={s.hintCount}>{signedCount} of {members.length}</AppText>
              {next ? ' signed · every member must sign' : ' signed · pledge complete'}
            </AppText>
          }
          actions={[
            next
              ? { label: `${next.name.split(' ')[0]}: sign or thumb`, icon: 'fingerprint', onPress: () => setSigning(next.name) }
              : { label: 'Back to group', onPress: () => navigation.popTo(MFI_ROUTES.GROUP, { group: made?.id ?? key, pledge: 'done' }, { merge: true }) },
          ]}
        />
      }>
      {next ? (
        <NextStepCard
          title="Collect pledge signatures"
          description="Read the pledge aloud, then each member signs or gives a thumbprint."
          progress={{ done: signedCount, total: members.length, label: `${signedCount} of ${members.length} signed` }}
        />
      ) : (
        <NextStepCard
          state="done"
          title="Pledge complete"
          description={`All ${members.length} members signed. Go back to the group to request the group test (GRT).`}
        />
      )}
      <View style={s.langRow}>
        <View style={s.lang}>
          <SegmentedControl options={LANGUAGES} value={language} onChange={pickLanguage} />
        </View>
        <AppButton
          variant="secondary"
          icon="volume"
          title={reading ? 'Stop' : 'Read aloud'}
          onPress={toggleReading}
        />
      </View>

      <Card>
        <View style={s.points}>
          {PLEDGE_POINTS.map(p => (
            <IconLine key={p} label={p} icon="arrowRight" tone="muted" />
          ))}
        </View>
        <View style={s.tags}>
          {PLEDGE_TAGS.map(t => (
            <View key={t} style={s.tag}>
              <AppText variant="caption" bold style={s.tagText}>{t}</AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card padded={false}>
        {next ? null : (
          <View style={s.complete}>
            <SuccessBurst size={40} />
            <View style={s.completeText}>
              <AppText variant="sm" bold>Pledge complete</AppText>
              <AppText variant="xs" tone="muted">{`All ${members.length} members signed`}</AppText>
            </View>
          </View>
        )}
        {members.map((m, i) => (
          <MemberRow
            key={m.name}
            name={m.name}
            divider={i > 0 || !next}
            subtitle={signedAt[m.name] ? `${m.role} · ${signedAt[m.name]}` : m.role}
            right={
              signedAt[m.name] ? (
                <StatusChip label="Signed" tone="success" icon="check" size="md" />
              ) : (
                <AppButton variant="tonal" size="sm" icon="fingerprint" title="Sign / thumb" onPress={() => setSigning(m.name)} />
              )
            }
          />
        ))}
      </Card>

      <Card padded={false}>
        <View style={s.photoRow}>
          <View style={s.photoThumb}>
            <PhotoTile label="Group" captured={photo} height={56} emptyLabel="Group" onPress={takePhoto} />
          </View>
          <View style={s.photoText}>
            <AppText variant="sm" bold>Group photo</AppText>
            <AppText variant="xs" tone="muted">Optional · camera · geo-tagged</AppText>
          </View>
          <AppButton variant="tonal" size="sm" icon="camera" title="Take" onPress={takePhoto} />
        </View>
      </Card>

      <SignatureSheet
        visible={!!signing}
        onClose={() => setSigning(null)}
        title={`Pledge · ${signing ?? ''}`}
        meta="jlg-pledge-v1"
        onDone={signed}
      />
    </ScreenLayout>
  );
};

export default GroupPledgeScreen;
