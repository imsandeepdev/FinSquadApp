import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AnimatedNumber, AppButton, AppIcon, AppText, Avatar, BottomSheet, Card, EmptyState, InfoNote, ListCard, ListRow, NextStepCard,
  ScreenLayout, SearchBar, SegmentedControl, SkeletonList, StatusChip,
} from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { useMockLoad } from '../../../../common/utils/hooks/useMockLoad';
import { formatINR } from '../../../../common/utils/format';
import { TABS, TOTAL_STAGES, goToTab, stageProps } from '../../const';
import PendingCard from './PendingCard';
import {
  BRANCH, CENTER_OPTIONS, COMPLETED, COMPLETED_TODAY, DATE_OPTIONS, PENDING, Role, TODAY_DATE,
} from './const';
import { getStyles } from './styles';

type Tab = 'pending' | 'completed';
type Picker = 'date' | 'center';

/** Completed rows not listed in the preview ("+ 7 more"). */
const MORE_COMPLETED = COMPLETED_TODAY.count - COMPLETED.length;
const PENDING_TOTAL = PENDING.reduce((n, r) => n + r.amount, 0);

/**
 * S94 disbursement status (stage 9). Route param role: 'agent' (default, mockups 183/184/185) | 'finance' (186).
 * Agent view: Pending / Completed tabs and the agent's own fixes. Finance view: payout queue with retry / NEFT / export.
 */
const DisbursementScreen = () => {
  const navigation = useNavigation<any>();
  const role: Role = useRoute<any>().params?.role === 'finance' ? 'finance' : 'agent';
  const finance = role === 'finance';
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { loading, refreshing, onRefresh } = useMockLoad();
  const [query, setQuery] = useState('');
  const [date, setDate] = useState(TODAY_DATE);
  const [center, setCenter] = useState('all');
  const [picker, setPicker] = useState<Picker | null>(null);
  const [tab, setTab] = useState<Tab>('pending');
  // Payouts whose blocker was dealt with on their card (bank fixed, link resent, retry queued).
  const [resolved, setResolved] = useState<string[]>([]);
  const resolve = (id: string) => setResolved(list => (list.includes(id) ? list : [...list, id]));

  // The card counts what is still on this role, so it changes as the officer works through the list.
  const first = (name: string) => name.split(' ')[0];
  const mine = PENDING.filter(r => !resolved.includes(r.id) && (finance ? r.owner === 'ops' : r.owner !== 'ops'));
  const tasks = mine.map(r => (r.owner === 'officer' ? `fix the bank name for ${first(r.name)}` : `resend ${first(r.name)}'s autopay link`));
  const step = finance
    ? mine.length
      ? {
          title: `Retry ${mine.length} failed transfer${mine.length > 1 ? 's' : ''}`,
          description: 'Retry the instant transfer (IMPS) or switch to the bank batch transfer (NEFT). The other payouts wait on the field officer or the customer.',
        }
      : { state: 'done' as const, title: 'Nothing left to retry', description: 'The other payouts wait on the field officer or the customer.' }
    : mine.length
    ? {
        title: `${PENDING.length} payouts pending · ${mine.length} need you`,
        description: `${tasks.join(', ')}.`.replace(/^./, ch => ch.toUpperCase()),
      }
    : {
        state: 'waiting' as const,
        who: 'Operations',
        title: `${PENDING.length} payouts pending · none need you`,
        description: 'Operations retries the failed transfer. You can go on to repayment.',
      };

  const q = query.trim().toLowerCase();
  // Every mock payout belongs to today's date; the center filter matches by center code.
  const matches = (r: { name: string; appId: string; center: string }) =>
    date === TODAY_DATE && (center === 'all' || r.center === center) && `${r.name} ${r.appId}`.toLowerCase().includes(q);
  // Finance sees the payouts it can act on first.
  const pending = PENDING.filter(matches).sort((a, b) => Number(b.owner === 'ops' && finance) - Number(a.owner === 'ops' && finance));
  const completed = COMPLETED.filter(matches);
  const unfiltered = !q && center === 'all' && date === TODAY_DATE;
  const showCompleted = !finance && tab === 'completed';

  const pickerOptions = picker === 'date' ? DATE_OPTIONS : CENTER_OPTIONS;
  const pickerValue = picker === 'date' ? date : center;
  const pick = (v: string) => {
    if (picker === 'date') setDate(v);
    else setCenter(v);
    setPicker(null);
  };

  const chip = (label: string, which: Picker) => (
    <Pressable style={s.chip} onPress={() => setPicker(which)}>
      {which === 'date' ? <AppIcon name="calendar" size={16} color={themeColor.textMuted} /> : null}
      <AppText variant="xs" bold>{label}</AppText>
      {which === 'center' ? <AppIcon name="chevDown" size={16} color={themeColor.textMuted} /> : null}
    </Pressable>
  );

  const tile = (kind: 'success' | 'warning', label: string, count: number, amount: number) => (
    <Card style={[s.tile, kind === 'success' ? s.tileSuccess : s.tileWarning]} padded={false}>
      <AppText variant="xs" tone={kind}>{label}</AppText>
      <AnimatedNumber variant="title" num style={s.tileCount} value={count} />
      <AnimatedNumber variant="xs" tone="muted" num value={amount} format={n => formatINR(Math.round(n))} />
    </Card>
  );

  return (
    <ScreenLayout
      title={finance ? 'Disbursement queue' : 'Track the disbursements'}
      subtitle={`Step 9 of ${TOTAL_STAGES} · ${BRANCH}`}
      stage={stageProps(9)}
      onRefresh={onRefresh}
      refreshing={refreshing}
      banner={
        finance ? (
          <View style={s.roleRow}>
            <StatusChip label="Finance view" tone="review" icon="shieldCheck" size="sm" />
            <AppText variant="xs" tone="muted" numberOfLines={1} style={s.roleNote}>shown only with this role · same app</AppText>
          </View>
        ) : undefined
      }
      footer={
        finance ? (
          <ActionBar next="Home" actions={[{ label: 'Back to Home', onPress: () => goToTab(navigation, TABS.HOME) }]} />
        ) : (
          <ActionBar next="Collect · today's meetings" actions={[{ label: 'Go to repayment', onPress: () => goToTab(navigation, TABS.COLLECT) }]} />
        )
      }>
      <NextStepCard {...step} />

      <View style={s.tiles}>
        {tile('success', 'Completed today', COMPLETED_TODAY.count, COMPLETED_TODAY.amount)}
        {tile('warning', 'Pending', PENDING.length, PENDING_TOTAL)}
      </View>

      <View style={s.searchRow}>
        <View style={s.searchGrow}>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Customer or loan id" />
        </View>
        {finance ? <AppButton variant="secondary" icon="download" title="Export" onPress={() => toast.show('Export sent to your email (demo)')} /> : null}
      </View>

      <View style={s.filters}>
        {chip(date, 'date')}
        {chip(CENTER_OPTIONS.find(o => o.value === center)!.label, 'center')}
      </View>

      {finance ? null : (
        <SegmentedControl
          options={[
            { label: `Pending (${PENDING.length})`, value: 'pending' },
            { label: `Completed (${COMPLETED_TODAY.count})`, value: 'completed' },
          ]}
          value={tab}
          onChange={v => setTab(v as Tab)}
        />
      )}

      {loading ? (
        <View style={s.list}>
          <SkeletonList count={3} />
        </View>
      ) : showCompleted ? (
        completed.length ? (
          <>
            <Card padded={false}>
              {completed.map((r, i) => (
                <ListRow
                  key={r.appId}
                  divider={i > 0}
                  leading={<Avatar name={r.name} size={40} />}
                  title={r.name}
                  subtitle={`${r.appId} · ${r.group} · UTR ••${r.utrLast4}`}
                  right={
                    <View style={s.amountCol}>
                      <AppText variant="sm" bold num>{formatINR(r.amount)}</AppText>
                      <AppText variant="caption" tone="muted" num>{r.time}</AppText>
                    </View>
                  }
                />
              ))}
              {unfiltered ? (
                <View style={s.moreRow}>
                  <AppText variant="xs" tone="muted">{`+ ${MORE_COMPLETED} more · IMPS · all credited`}</AppText>
                </View>
              ) : null}
            </Card>
            <InfoNote>UTR is the bank’s transfer reference number.</InfoNote>
            <InfoNote>UTR is the bank’s transfer reference number.</InfoNote>
          </>
        ) : (
          <EmptyState icon="search" title="No completed payouts" description="Try another date, center or name." />
        )
      ) : pending.length ? (
        pending.map(r => <PendingCard key={r.id} row={r} role={role} onResolved={resolve} />)
      ) : (
        <EmptyState icon="search" title="No pending payouts" description="Try another date, center or name." />
      )}

      <BottomSheet visible={!!picker} onClose={() => setPicker(null)} title={picker === 'date' ? 'Date' : 'Center'}>
        <ListCard
          items={pickerOptions.map(o => ({
            title: o.label,
            chevron: false,
            onPress: () => pick(o.value),
            right: o.value === pickerValue ? <AppIcon name="check" size={20} /> : undefined,
          }))}
        />
      </BottomSheet>
    </ScreenLayout>
  );
};

export default DisbursementScreen;
