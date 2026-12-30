import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppButton, AppText, Avatar, Banner, Card, ChipGroup, EmptyState, NextStepCard, ScreenLayout, SkeletonList, StatusChip,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { useMockLoad } from '../../../../common/utils/hooks/useMockLoad';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { OFFICER } from '../../mock';
import CollectPayment from '../CollectPayment';
import { CollectMember } from '../types';
import { BUCKETS, CONTACT_RULE, ROWS } from './const';
import { getStyles } from './styles';

/** Overdue list (194): DPD buckets, promises, call / record a visit. */
const OverdueScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { loading, refreshing, onRefresh } = useMockLoad();
  const [bucket, setBucket] = useState('all');
  const [sheet, setSheet] = useState<{ open: boolean; member?: CollectMember }>({ open: false });

  const inBucket = (b: string) => ROWS.filter(r => b === 'all' || r.bucket === b);
  const rows = inBucket(bucket);
  // Longest overdue first: the card names who to start with.
  const oldest = ROWS.reduce((a, b) => (parseInt(b.dpd, 10) > (parseInt(a.dpd, 10) || 0) ? b : a));
  const oldestDays = parseInt(oldest.dpd, 10) || 0;

  return (
    <ScreenLayout
      title="Follow up overdue"
      subtitle={`${ROWS.length} members · ${OFFICER.name}`}
      onRefresh={onRefresh}
      refreshing={refreshing}
      banner={<Banner kind="warning" text={CONTACT_RULE} />}>
      <NextStepCard
        title={`${ROWS.length} members behind · start with the oldest, ${oldestDays} days`}
        description={`${oldest.member.name} is ${oldestDays} days past due (DPD). Call her first, then record a visit or a promise to pay.`}
      />
      <ChipGroup scroll value={bucket} onChange={setBucket} options={BUCKETS.map(b => ({ ...b, count: inBucket(b.value).length }))} />

      {loading ? (
        <SkeletonList count={3} />
      ) : rows.length === 0 ? (
        <EmptyState icon="checkCircle" title="No overdue members" description="Nobody is in this bucket." />
      ) : (
        rows.map(r => (
          <Card key={r.member.loanId} padded={false}>
            <Pressable
              disabled={!r.account}
              onPress={() => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { member: r.account })}
              style={s.top}>
              <Avatar name={r.member.name} size={36} />
              <View style={s.who}>
                <AppText variant="body" bold numberOfLines={1}>{r.member.name}</AppText>
                <AppText variant="xs" tone="muted" numberOfLines={1}>{r.member.group} · {r.center}</AppText>
              </View>
              <View style={s.amount}>
                <AppText variant="body" bold tone="danger" num>{formatINR(r.member.due)}</AppText>
                <AppText variant="caption" tone="muted">{r.dpd}</AppText>
              </View>
            </Pressable>
            <View style={s.detail}>
              <AppText variant="xs" style={s.detailText}>{r.detail}</AppText>
              <StatusChip
                size="sm"
                tone={r.promise.broken ? 'danger' : 'warning'}
                icon={r.promise.broken ? 'xOct' : 'calendar'}
                label={r.promise.label}
                keepCase={!r.promise.broken}
              />
            </View>
            <View style={s.actions}>
              <AppButton
                size="sm"
                variant="secondary"
                icon="phone"
                title="Call"
                onPress={() => toast.show(`Calling ${r.member.name} (demo)`, { tone: 'info', icon: 'phone' })}
              />
              <AppButton
                size="sm"
                variant="tonal"
                title="Record visit / promise"
                containerStyle={{ flex: 1 }}
                onPress={() => setSheet({ open: true, member: r.member })}
              />
            </View>
          </Card>
        ))
      )}

      <CollectPayment visible={sheet.open} member={sheet.member} onClose={() => setSheet(p => ({ ...p, open: false }))} />
    </ScreenLayout>
  );
};

export default OverdueScreen;
