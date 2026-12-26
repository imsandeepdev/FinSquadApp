import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, Callout, Card, NextStepCard, ScreenLayout, SectionCard, SegmentedControl, SignatureSheet, SignatureResult, StatusChip, Toggle,
} from '../../../../components';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { WITNESS_LABELS, padSignature } from '../../../../reduxSaga/Helper/loan/loanHelper';
import { payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { PadSignature } from '../../../../reduxSaga/TypeRequest/loan';
import { Language } from '../../../../reduxSaga/TypeRequest/payout';
import { STEP, TOTAL_STAGES, stageProps } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { usePayoutApi } from '../../useStageApi';
import { styles } from './styles';

const LANGUAGES: { label: string; value: Language }[] = [{ label: 'English', value: 'en' }, { label: 'हिन्दी', value: 'hi' }];
/** The leader signs, so the leader cannot be the witness of their own thumb. */
const WITNESSES = WITNESS_LABELS.filter(w => !/center/i.test(w));

/** Center declaration (56): the points are read out to the members present, then the center leader signs once for all loans waiting (57). */
const ApiCentreDeclaration: React.FC<{ centerId: number }> = ({ centerId }) => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const { theme: { themeColor } } = useTheme();
  const { dispatch, payout, call } = usePayoutApi();
  const read = call('fetchDeclaration');
  const d = payout.declaration?.center.id === centerId ? payout.declaration : null;
  const [language, setLanguage] = useState<Language>('hi');
  const [present, setPresent] = useState<number[]>([]);
  const [readAloud, setReadAloud] = useState(false);
  const [signature, setSignature] = useState<PadSignature | null>(null);
  const [signing, setSigning] = useState(false);

  const load = useCallback(() => {
    dispatch(payoutRequests.fetchDeclaration(centerId));
  }, [dispatch, centerId]);
  useFocusEffect(load);

  if (!d) return <FileGate title="Center declaration" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the declaration" onRetry={load} />;

  const { leader } = d;
  const text = d.texts[language];
  const leaderHere = !!leader && present.includes(leader.customerId);
  const missing = [!leaderHere && 'the center leader present', !readAloud && 'tick that you read it out', !signature && 'the leader’s signature'].filter(Boolean);

  // What was read and signed belongs to one language's text.
  const changeLanguage = (v: string) => {
    setLanguage(v as Language);
    setReadAloud(false);
    setSignature(null);
  };
  const toggle = (id: number) => setPresent(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  const onSigned = (r: SignatureResult) => {
    setSigning(false);
    const pad = padSignature(r);
    if (pad) setSignature(pad);
    else toast.show('Could not read the signature. Sign again.', { tone: 'danger' });
  };
  const save = () =>
    signature &&
    dispatch(
      payoutRequests.signDeclaration(
        { centerId, language, version: text.version, membersPresent: present, readAloud: true, signature },
        {
          onSuccess: () => {
            toast.show('Center declaration signed');
            navigation.goBack();
          },
          onError: e => {
            if (isSessionError(e)) return;
            toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' });
            // New wording, or an empty pad: read and sign again.
            if (e.code === 'CONSENT_VERSION_STALE') setReadAloud(false);
            if (e.code === 'CONSENT_VERSION_STALE' || e.fields?.image || e.fields?.['signature.image']) setSignature(null);
          },
        },
      ),
    );

  const canSign = d.needed && !!leader;
  return (
    <ScreenLayout
      title="Center declaration"
      subtitle={`Step ${STEP.predisb} of ${TOTAL_STAGES} · ${d.center.name}`}
      stage={stageProps(STEP.predisb)}
      onRefresh={load}
      refreshing={read.loading}
      footer={
        canSign ? (
          <ActionBar
            hint={missing.length ? `Still needed: ${missing.join(' · ')}` : undefined}
            actions={[{ label: 'Save the declaration', disabled: missing.length > 0, loading: call('signDeclaration').loading, onPress: save }]}
          />
        ) : (
          // Nothing to sign (signed already, or no leader yet): still a way on, back to where the officer came from.
          <ActionBar hint={leader ? 'Nothing to sign here now' : 'Comes back once the center has a leader'} actions={[{ label: 'Back to the payout papers', icon: 'chevLeft', onPress: () => navigation.goBack() }]} />
        )
      }>
      {!leader ? (
        <Callout tone="warning" icon="clock" title="No center leader yet" description="The leader is known once a group of this center has passed its GRT." />
      ) : d.needed ? (
        <NextStepCard title={`${leader.name} signs for the center`} description="Read the points out to the members, tick who is present, then take the leader’s signature or thumb." />
      ) : (
        <NextStepCard
          state="done"
          title="Nothing to sign now"
          description={d.last ? `Signed by ${d.last.signedBy} on ${fromApiDate(d.last.signedAt)} · ${d.last.membersPresent} of ${d.last.memberCount} present` : undefined}
        />
      )}

      <SegmentedControl options={LANGUAGES} value={language} onChange={changeLanguage} />
      <Card>
        <View style={styles.points}>
          {text.points.map(p => (
            <View key={p} style={styles.point}>
              <AppIcon name="arrowRight" size={18} color={themeColor.textMuted} />
              <AppText variant="sm" style={styles.pointText}>{p}</AppText>
            </View>
          ))}
        </View>
      </Card>

      {canSign ? (
        <>
          <Toggle label="I read the points out to the members" value={readAloud} onValueChange={setReadAloud} error={readAloud ? undefined : 'Required'} />
          <SectionCard title="Members present" icon="users" titleStyle="bold" meta={`${present.length} of ${d.members.length}`}>
            <View style={styles.points}>
              {d.members.map(m => (
                <Toggle
                  key={m.customerId}
                  label={m.name}
                  description={`${m.group}${m.leader ? ' · center leader' : ''}`}
                  value={present.includes(m.customerId)}
                  onValueChange={() => toggle(m.customerId)}
                />
              ))}
            </View>
          </SectionCard>
          <Card variant={signature ? 'default' : 'dashed'} onPress={() => setSigning(true)}>
            <View style={styles.sigHead}>
              <AppText variant="caps" tone="muted" numberOfLines={1} style={styles.sigTitle}>{`Center leader · ${leader!.name}`}</AppText>
              <StatusChip label={signature ? 'Signed' : 'Not signed'} tone={signature ? 'success' : 'neutral'} icon={signature ? 'check' : undefined} size="sm" dashed={!signature} />
            </View>
            <View style={styles.sigBody}>
              <AppIcon name={signature?.mode === 'THUMB' ? 'fingerprint' : 'pen'} size={40} color={signature ? themeColor.tone.info.solid : themeColor.textSubtle} />
              <AppText variant="xs" tone="muted">{signature ? 'Tap to sign again' : 'Tap to sign or give a thumb impression'}</AppText>
            </View>
          </Card>
          <SignatureSheet visible={signing} onClose={() => setSigning(false)} title={`Center leader · ${leader!.name}`} meta={text.version} witnessOptions={WITNESSES} onDone={onSigned} />
        </>
      ) : null}
    </ScreenLayout>
  );
};

export default ApiCentreDeclaration;
