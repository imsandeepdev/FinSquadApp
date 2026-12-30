import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { ActionBar, AppIcon, AppText, Avatar, Callout, Card, ListCard, NextStepCard, ScreenLayout, StatusChip } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { maskAadhaar } from '../../../../common/utils/format';
import { TOTAL_STAGES, stageProps } from '../../const';
import { hhmm } from '../../Confirmation/Kfs/const';
import { AGREEMENT, BORROWER, FAILURE_HINT, LINK_SENT, SIGNERS } from './const';
import { getStyles } from './styles';

/** S50 loan agreement eSign (stage 8, mockup 180): both signers, link status, refresh / resend. */
const EsignScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);
  // Demo: the borrower signs on her phone, so the second refresh finds both signatures.
  const [refreshes, setRefreshes] = useState(0);
  const bothSigned = refreshes >= 2;
  const signers = SIGNERS.map(p => (bothSigned ? { ...p, signed: true, signedAt: p.signedAt ?? `06 Nov, ${hhmm()}` } : p));
  const signedCount = signers.filter(p => p.signed).length;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const refresh = () => {
    setRefreshing(true);
    timer.current = setTimeout(() => {
      setRefreshing(false);
      setRefreshes(n => n + 1);
      toast.show(refreshes >= 1 ? `${BORROWER.name} signed · 2 of 2 signed` : 'Status refreshed · 1 of 2 signed', { tone: 'info' });
    }, 800);
  };
  const done = () =>
    navigation.dispatch(StackActions.popTo(MFI_ROUTES.PRE_DISBURSEMENT, { repaymentMode: 'autopay', esigned: true }, { merge: true }));
  const resend = () => {
    toast.show('eSign link resent by SMS');
    navigation.dispatch(StackActions.popTo(MFI_ROUTES.PRE_DISBURSEMENT, { repaymentMode: 'autopay' }, { merge: true }));
  };

  return (
    <ScreenLayout
      title="Customer signs the agreement"
      subtitle={`Step 8 of ${TOTAL_STAGES} · ${BORROWER.name} · ${BORROWER.appId}`}
      stage={stageProps(8)}
      footer={
        <ActionBar
          next="Pre-disbursement checklist"
          actions={
            bothSigned
              ? [{ label: 'Done', onPress: done }]
              : [
                  { label: 'Resend link', onPress: resend },
                  { label: 'Refresh status', icon: 'refresh', loading: refreshing, onPress: refresh },
                ]
          }
        />
      }>
      {bothSigned ? (
        <NextStepCard state="done" title="Both have signed the loan agreement" description="Go back to the checklist to continue." />
      ) : (
        <NextStepCard
          state="waiting"
          who="Customer"
          title={`${signers.filter(p => !p.signed).map(p => p.name.split(' ')[0]).join(' and ')} must sign the loan agreement`}
          description="They sign on their phones with Aadhaar eSign (an online signature). Tap Refresh status to check."
          progress={{ done: signedCount, total: signers.length, label: `${signedCount} of ${signers.length} signed` }}
        />
      )}
      <Card>
        <View style={s.doc}>
          <View style={s.docIcon}>
            <AppIcon name="file" size={28} color={themeColor.primaryLightText} />
            <View style={s.docBadge}>
              <AppText variant="caps" tone="inverse" style={s.docBadgeText}>PDF</AppText>
            </View>
          </View>
          <View style={s.docText}>
            <AppText variant="body" bold>{AGREEMENT.title}</AppText>
            <AppText variant="xs" tone="muted" num>{AGREEMENT.meta}</AppText>
          </View>
          <Pressable hitSlop={8} style={s.viewLink} onPress={() => toast.show('The agreement PDF opens in the viewer (demo)', { tone: 'info' })}>
            <AppText variant="sm" bold>View</AppText>
          </Pressable>
        </View>
      </Card>

      <ListCard
        items={[
          ...signers.map(p => ({
            title: p.name,
            subtitle: p.signed ? `${p.role} · signed ${p.signedAt}` : `${p.role} · ${maskAadhaar(p.aadhaarLast4!)}`,
            leading: <Avatar name={p.name} size={40} />,
            right: p.signed ? (
              <StatusChip label="Signed" tone="success" icon="check" size="sm" />
            ) : (
              <StatusChip label="Pending" tone="warning" icon="clock" size="sm" />
            ),
          })),
          {
            title: 'Link sent by SMS',
            subtitle: `${LINK_SENT.sentAt} · valid ${LINK_SENT.validFor}`,
            icon: 'send',
            tone: 'success',
          },
        ]}
      />

      <Callout icon="info" description={FAILURE_HINT} />
    </ScreenLayout>
  );
};

export default EsignScreen;
