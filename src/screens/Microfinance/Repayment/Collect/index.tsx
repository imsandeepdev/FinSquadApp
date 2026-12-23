import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, SectionList, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { AppIcon, AppText, Callout, Card, ChipGroup, EmptyState, Eyebrow, MeterBar, ScreenLayout, SearchBar, SkeletonList, StatusChip } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatMoney } from '../../../../utils/format';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { CollectionItem, CollectView } from '../../../../reduxSaga/TypeRequest/collect';
import CallButton from '../../CallButton';
import { useCollectApi } from '../../useStageApi';
import { EMPTY, VIEWS, byCenter } from './const';
import { getStyles } from './styles';

const SEARCH_DELAY_MS = 350;

/** Collect tab (59): today's money, cash in hand (64), and the loans to collect from, by center. Route param `view` opens a filter. */
const CollectScreen = () => {
  const navigation = useNavigation<any>();
  const asked: CollectView | undefined = useRoute<any>().params?.view;
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchCollections');
  const [view, setView] = useState<CollectView>(asked ?? 'today');
  const [query, setQuery] = useState('');
  /** The view the stored list was asked for; another one is still loading. */
  const [shown, setShown] = useState<CollectView | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (asked) setView(asked);
  }, [asked]);

  const load = useCallback(() => {
    dispatch(collectRequests.fetchCollections({ view, q: q || undefined }, { onSuccess: () => setShown(view) }));
  }, [dispatch, view, q]);
  const refresh = () => {
    load();
    dispatch(collectRequests.fetchCash());
  };
  const latest = useRef(load);
  latest.current = load;
  useFocusEffect(
    useCallback(() => {
      latest.current();
      dispatch(collectRequests.fetchCash());
      // `view` loads at once, typing waits below.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dispatch, view]),
  );
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) {
      typed.current = true;
      return;
    }
    const t = setTimeout(() => latest.current(), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [q]);

  const data = collect.collections;
  const list = data && shown === view ? data : null;
  const sections = useMemo(() => byCenter(list?.items ?? []), [list]);
  const cash = collect.cash;
  const sum = data?.summary;

  const row = (item: CollectionItem, last: boolean) => {
    const due = item.overdue + item.dueToday;
    return (
      <Card padded={false} style={last ? s.lastRow : undefined} onPress={() => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: item.loanId })}>
        <View style={s.row}>
          <View style={s.titleWrap}>
            <AppText variant="body" bold numberOfLines={1}>{item.name}</AppText>
            <AppText variant="xs" tone="muted" numberOfLines={1}>{[item.group, item.loanNo].filter(Boolean).join(' · ')}</AppText>
            <View style={s.chips}>
              {item.paidToday > 0 ? <StatusChip size="sm" keepCase label={`Paid ${formatMoney(item.paidToday)} today`} tone="success" icon="check" /> : null}
              {item.daysLate > 0 ? <StatusChip size="sm" keepCase label={`${item.daysLate} days late`} tone="danger" icon="alert" /> : null}
            </View>
          </View>
          <View style={s.right}>
            <AppText variant="h" num tone={item.overdue > 0 ? 'danger' : 'default'}>{formatMoney(due || item.nextAmount || 0)}</AppText>
            <AppText variant="caption" tone="muted">{due ? 'to collect' : item.nextDueDate ? `on ${fromApiDate(item.nextDueDate)}` : ''}</AppText>
            {item.phone ? <CallButton phone={item.phone} /> : null}
          </View>
        </View>
      </Card>
    );
  };

  const top = (
    <View style={s.top}>
      {sum ? (
        <Card style={s.card}>
          <AppText variant="caps" tone="muted">Collected today</AppText>
          <View style={s.baseline}>
            <AppText variant="title" num>{formatMoney(sum.collectedToday)}</AppText>
            <AppText variant="sm" tone="muted" num>{`Cash ${formatMoney(sum.cash)} · UPI ${formatMoney(sum.upi)}`}</AppText>
          </View>
          <View style={s.between}>
            <AppText variant="sm" num>Due today <AppText variant="sm" bold num>{formatMoney(sum.dueToday)}</AppText></AppText>
            <AppText variant="sm" num tone={sum.overdue > 0 ? 'danger' : 'default'}>Overdue <AppText variant="sm" bold num tone={sum.overdue > 0 ? 'danger' : 'default'}>{formatMoney(sum.overdue)}</AppText></AppText>
          </View>
        </Card>
      ) : null}
      {cash ? (
        <Card style={s.card} onPress={() => navigation.navigate(MFI_ROUTES.CASH)}>
          <View style={s.between}>
            <View style={s.inline}>
              <AppIcon name="wallet" size={18} color={themeColor.textMuted} />
              <AppText variant="h2">Cash in hand</AppText>
            </View>
            <AppText variant="xs" tone="muted" num>{`limit ${formatMoney(cash.limit)}`}</AppText>
          </View>
          <View style={s.between}>
            <AppText variant="h" num tone={cash.overLimit ? 'danger' : 'default'}>{formatMoney(Math.max(0, cash.cashInHand))}</AppText>
            <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
          </View>
          <MeterBar percent={cash.limit ? Math.min(100, (Math.max(0, cash.cashInHand) / cash.limit) * 100) : 0} />
          {cash.overLimit ? <AppText variant="xs" bold tone="danger">Above the limit: deposit it soon</AppText> : null}
        </Card>
      ) : null}
      <ChipGroup scroll value={view} onChange={v => setView(v as CollectView)} options={VIEWS.map(v => ({ ...v, count: data?.counts[v.value] }))} />
      <SearchBar value={query} onChangeText={setQuery} placeholder="Name, loan number, group or center" />
      {view === 'overdue' && data ? (
        <AppText variant="xs" tone="muted" num>{Object.entries(data.late).map(([days, n]) => `${days} days: ${n}`).join(' · ')}</AppText>
      ) : null}
      {read.error && !read.loading ? (
        <Callout tone={read.error.status === 0 ? 'warning' : 'danger'} icon="alert" title="Could not load the list" description={read.error.message} action={{ label: 'Retry', onPress: load }} />
      ) : null}
    </View>
  );

  return (
    <ScreenLayout
      scroll={false}
      header={
        <View style={s.header}>
          <View style={s.titleWrap}>
            <Eyebrow>{data ? fromApiDate(data.today) : 'Repayment'}</Eyebrow>
            <AppText variant="display">Collect</AppText>
          </View>
        </View>
      }>
      <SectionList
        sections={sections}
        keyExtractor={i => String(i.loanId)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        ListHeaderComponent={top}
        renderSectionHeader={({ section }) => (
          <View style={s.section}>
            <AppText variant="caps" tone="muted">{section.title}</AppText>
            <AppText variant="caption" tone="muted" num>{section.time}</AppText>
          </View>
        )}
        renderItem={({ item, index, section }) => row(item, index === section.data.length - 1)}
        ListEmptyComponent={
          !list ? (
            read.error ? null : <SkeletonList count={4} />
          ) : (
            <EmptyState icon={q ? 'search' : 'checkCircle'} title={q ? 'No match' : EMPTY[view].title} description={q ? 'Try another name or number.' : EMPTY[view].description} />
          )
        }
        ListFooterComponent={list && list.more > 0 ? <AppText variant="xs" tone="muted" align="center">{`${list.more} more loans: search to find them`}</AppText> : null}
        refreshControl={<RefreshControl refreshing={read.loading && !!list} onRefresh={refresh} tintColor={themeColor.appColor} colors={[themeColor.appColor]} />}
      />
    </ScreenLayout>
  );
};

export default CollectScreen;
