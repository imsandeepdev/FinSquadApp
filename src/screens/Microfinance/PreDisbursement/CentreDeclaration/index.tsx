import React, { useState } from 'react';
import { View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppButton, AppIcon, AppText, Avatar, Card, NextStepCard, ScreenLayout, SectionCard, SegmentedControl, SignatureSheet, StatusChip, Toggle,
} from '../../../../components';
import type { SignatureResult } from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { TOTAL_STAGES, stageProps } from '../../const';
import { CENTER, LANGUAGES, LEADER, MEMBERS_TOTAL, POINTS, PRESENT, TAGS, WITNESSES } from './const';
import { styles } from './styles';

interface Signature {
  mode: SignatureResult['mode'];
  time: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const clock = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** S93 centre declaration (stage 8, mockup 182): leader signs once per centre per disbursement batch. */
const CentreDeclarationScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const { theme: { themeColor } } = useTheme();
  const [lang, setLang] = useState('en');
  const [sig, setSig] = useState<Signature | null>({ mode: 'thumb', time: '10:41' });
  const [signing, setSigning] = useState(false);
  const [attested, setAttested] = useState(false);
  const [photo, setPhoto] = useState(false);

  const save = () =>
    navigation.dispatch(StackActions.popTo(MFI_ROUTES.PRE_DISBURSEMENT, { declarationSigned: true }, { merge: true }));

  return (
    <ScreenLayout
      title="Sign the centre declaration"
      subtitle={`Step 8 of ${TOTAL_STAGES} · ${CENTER.name}`}
      stage={stageProps(8)}
      footer={
        <ActionBar
          next="Pre-disbursement checklist"
          hint={!sig ? 'The centre leader must sign first' : !attested ? 'Tick the confirmation to save' : undefined}
          actions={[
            { label: photo ? 'Photo added' : 'Photo', icon: photo ? 'check' : 'camera', onPress: () => setPhoto(true) },
            { label: 'Save declaration', disabled: !sig || !attested, onPress: save },
          ]}
        />
      }>
      <NextStepCard
        title={!sig ? `Get ${LEADER.name.split(' ')[0]}'s signature or thumb` : !attested ? 'Confirm the members were present' : 'Save the declaration'}
        description={
          !sig
            ? 'The center leader signs once for the whole batch. Read the points aloud first.'
            : !attested
            ? 'Read the points to the members, then tick the confirmation below.'
            : 'Everything is ready. Save it to finish this step.'
        }
      />
      <View style={styles.langRow}>
        <View style={styles.langSwitch}>
          <SegmentedControl options={LANGUAGES} value={lang} onChange={setLang} />
        </View>
        <AppButton variant="secondary" icon="volume" title="Read aloud" onPress={() => toast.show('Read aloud plays the declaration in the app (demo)', { tone: 'info' })} />
      </View>

      <Card>
        <View style={styles.points}>
          {POINTS.map(p => (
            <View key={p} style={styles.point}>
              <AppIcon name="arrowRight" size={18} color={themeColor.textMuted} />
              <AppText variant="sm" style={styles.pointText}>{p}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.tags}>
          {TAGS.map(t => (
            <StatusChip key={t} label={t} tone="neutral" size="sm" keepCase />
          ))}
        </View>
      </Card>

      <SectionCard title="Members present" icon="users" titleStyle="bold" meta={`${PRESENT.length} of ${MEMBERS_TOTAL}`}>
        <View style={styles.grid}>
          {PRESENT.map(name => (
            <Avatar key={name} name={name} size={30} />
          ))}
        </View>
      </SectionCard>

      <Card variant={sig ? 'default' : 'dashed'} onPress={() => setSigning(true)}>
        <View style={styles.sigHead}>
          <AppText variant="caps" tone="muted" numberOfLines={1} style={styles.sigTitle}>{`Center leader · ${LEADER.name}`}</AppText>
          {sig ? (
            <StatusChip label="Signed" tone="success" icon="check" size="sm" />
          ) : (
            <StatusChip label="Not signed" tone="neutral" size="sm" dashed />
          )}
        </View>
        <View style={styles.sigBody}>
          <AppIcon
            name={sig?.mode === 'thumb' ? 'fingerprint' : 'pen'}
            size={40}
            color={sig ? themeColor.tone.info.solid : themeColor.textSubtle}
          />
          <AppText variant="xs" tone="muted" num>
            {sig ? `${sig.mode === 'thumb' ? 'Thumb' : 'Signature'} · ${sig.time}` : 'Tap to sign or give a thumb impression'}
          </AppText>
        </View>
      </Card>

      <Toggle label="I confirm the members above were present and heard this read out" value={attested} onValueChange={setAttested} />

      <SignatureSheet
        visible={signing}
        onClose={() => setSigning(false)}
        title={`Center leader · ${LEADER.name}`}
        meta="centre-decl-v1"
        witnessOptions={WITNESSES}
        onDone={r => {
          setSig({ mode: r.mode, time: clock() });
          setSigning(false);
        }}
      />
    </ScreenLayout>
  );
};

export default CentreDeclarationScreen;
