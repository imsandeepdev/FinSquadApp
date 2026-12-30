import React, { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, AppIcon, AppText, Card, InfoNote, NextStepCard, ScreenLayout, SectionCard, StatusChip, SuccessBurst, Timeline } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import { PEOPLE } from '../../mock';
import Chain from './Chain';
import FixList from './FixList';
import { APPROVAL_TRAIL, CHAINS, CREDIT_STEP, FIX_ITEMS, PRE_DISBURSEMENT_STEP, SENT_BACK, StatusScenario } from './const';
import { getStyles } from './styles';

/** Stage 7 · where the application is with credit: awaiting a decision (171) or sent back to fix (172). */
const ApplicationStatusScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const scenario: StatusScenario = route.params?.scenario ?? 'awaiting';
  const sentBack = scenario === 'sentBack';
  const person = sentBack ? PEOPLE.kamla : PEOPLE.sunita;

  // The loan use counts as fixed once the officer is back from the loan form.
  const [utilisationFixed, setUtilisationFixed] = useState(false);
  const fixing = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (fixing.current) {
        fixing.current = false;
        setUtilisationFixed(true);
      }
    }, []),
  );
  const items = FIX_ITEMS.map(i => ({ ...i, done: i.key === 'photo' || utilisationFixed }));
  const left = items.filter(i => !i.done).length;

  const resend = () => {
    toast.show(`Resent to credit · ${person.name}`);
    goToTab(navigation, TABS.HOME);
  };

  const awaitingBody = (
    <>
      <NextStepCard
        state="waiting"
        who="Credit team"
        title="Credit is reviewing · you will be told here"
        description={`${person.name}'s application ${person.appId} is with the Credit team. Nothing to do now.`}
      />
      <Card variant="ink">
        <View style={s.toast}>
          <View style={s.burst}>
            <SuccessBurst size={44} />
          </View>
          <AppText variant="body" bold tone="inverse">KFS accepted · sent to credit</AppText>
        </View>
      </Card>
      <Chain nodes={CHAINS.awaiting} />
      <SectionCard title="Approval trail" titleStyle="bold" icon="activity" meta={<StatusChip label="With credit" tone="review" icon="eye" />}>
        <Timeline
          items={[
            ...APPROVAL_TRAIL.map(t => ({ ...t, status: 'done' as const })),
            { ...CREDIT_STEP, status: 'current', right: <StatusChip label="Credit" tone="warning" icon="clock" size="sm" /> },
            { ...PRE_DISBURSEMENT_STEP, status: 'pending' },
          ]}
        />
      </SectionCard>
      <InfoNote>Credit decides in the admin panel. If they send it back, you fix it here.</InfoNote>
    </>
  );

  const sentBackBody = (
    <>
      <NextStepCard
        title={left ? `Fix ${left} of ${items.length} items, then resend` : 'All fixed · resend to credit'}
        description={left ? 'Credit sent it back. Tap Fix on each item below.' : 'Everything credit asked for is done. Send it back to them.'}
        progress={{ done: items.length - left, total: items.length, label: `${items.length - left} of ${items.length} fixed` }}
      />
      <Card style={s.sentBack}>
        <View style={s.eyebrow}>
          <AppIcon name="refresh" size={16} color={themeColor.tone.warning.fg} />
          <AppText variant="caps" tone="warning">Sent back by credit · fix and resend</AppText>
        </View>
        <AppText variant="h">{SENT_BACK.title}</AppText>
        <AppText variant="sm" style={{ color: themeColor.primaryLightText }}>{SENT_BACK.quote}</AppText>
        <AppText variant="caption" tone="muted">{SENT_BACK.by}</AppText>
      </Card>
      <FixList
        items={items}
        onFix={() => {
          fixing.current = true;
          navigation.navigate(MFI_ROUTES.LOAN_APPLICATION);
        }}
      />
      <Chain nodes={CHAINS.sentBack} />
      <InfoNote>Amount and terms are unchanged, so the signed KFS still holds.</InfoNote>
    </>
  );

  return (
    <ScreenLayout
      title={sentBack ? 'Sent back to fix' : 'With the Credit team'}
      subtitle={`Step 7 of ${TOTAL_STAGES} · ${person.name} · ${person.appId}`}
      stage={stageProps(7)}
      headerRight={[{ icon: 'more', onPress: () => toast.show('More actions coming soon', { tone: 'info' }) }]}
      footer={
        <ActionBar
          next={sentBack && !left ? 'Back to Home · credit reviews again' : undefined}
          hint={sentBack ? (left ? `Fix ${left} more item${left > 1 ? 's' : ''} to resend` : 'All fixed · ready to resend') : undefined}
          actions={
            sentBack
              ? [{ label: 'Resend to credit', icon: 'send', disabled: left > 0, onPress: resend }]
              : [
                  { label: `Next member: ${PEOPLE.kamla.name.split(' ')[0]}`, onPress: () => navigation.setParams({ scenario: 'sentBack' }) },
                  { label: 'Back to Home', onPress: () => goToTab(navigation, TABS.HOME) },
                ]
          }
        />
      }>
      {sentBack ? sentBackBody : awaitingBody}
    </ScreenLayout>
  );
};

export default ApplicationStatusScreen;
