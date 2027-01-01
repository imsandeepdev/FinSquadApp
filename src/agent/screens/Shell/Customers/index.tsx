import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  AppButton, Callout, ChipGroup, EmptyState, ScreenLayout, SearchBar, SegmentedControl, SkeletonList, TabHeader,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { maskMobile } from '../../../../common/utils/format';
import { hasMoreCustomers } from '../../../../reduxSaga/Helper/customers/customersHelper';
import { callState } from '../../../../reduxSaga/Slice/common/apiStatus';
import { customersRequests } from '../../../../reduxSaga/Slice/customers/customersSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { toChip } from '../chip';
import { useOpenCustomer } from '../useOpenCustomer';
import LeadCard from './LeadCard';
import { FILTERS, SEGMENTS } from './const';
import { styles } from './styles';
import { AppFilter, Segment } from './types';

const PAGE = 20;
const SEARCH_DELAY_MS = 350;
/**
 * Customers tab (GET /mobile/customers). Route param `segment` ('onboarding' default | 'applications') picks
 * the tab, `status` its first chip; search (q) on both tabs, status chips with counts on Applications; Load more pages with nextCursor.
 * Tapping a card opens the screen the server names for it, with that customer's file loaded.
 */
const CustomersScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();
  const params = useRoute<any>().params;
  const segment: Segment = params?.segment === 'applications' ? 'applications' : 'onboarding';
  /** A Home stage tile (1 to 10): the customers waiting in that stage, with center chips; segment and status are not read then. */
  const stage: number | undefined = typeof params?.stage === 'number' ? params.stage : undefined;
  const [centerId, setCenterId] = useState<number | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AppFilter>(params?.status ?? 'all');
  const { open, opening } = useOpenCustomer();
  // The tab stays mounted: each visit from Home brings its own chip.
  useEffect(() => {
    if (params?.status) setFilter(params.status);
    setCenterId(undefined);
  }, [params]);
  const list = useAppSelector(s => s.customers);
  // The button is the server's (menu 94, `buttons`): the branch's staff see this list without it. A server without the menu: as before.
  const canAdd = useAppSelector(st => !st.branch.menu || st.branch.menu.buttons.includes('newCustomer'));
  const first = callState(list.status, 'fetchCustomers');
  const more = callState(list.status, 'fetchMoreCustomers');

  const q = query.trim();
  const load = useCallback(() => {
    dispatch(customersRequests.fetchCustomers(
      stage ? { stage, centerId, q: q || undefined, limit: PAGE }
        : segment === 'applications' ? { segment, status: filter, q: q || undefined, limit: PAGE } : { segment, q: q || undefined, limit: PAGE },
    ));
  }, [dispatch, segment, filter, q, stage, centerId]);

  // Refresh on every visit (a saved customer moves up); a new search / tab / chip waits a moment.
  useFocusEffect(load);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const t = setTimeout(load, SEARCH_DELAY_MS);
    return () => clearTimeout(t);
  }, [load]);

  const filterOptions = FILTERS.map(f => ({ ...f, count: list.counts?.[f.value] }));
  // The list in the store may belong to the other tab until the new one answers.
  const showing = stage ? list.query.stage === stage : !list.query.stage && (list.query.segment === segment || (segment === 'onboarding' && !list.query.segment));
  const centerOptions = [
    { label: 'All', value: 'all', count: list.stage?.count },
    ...(list.centers ?? []).map(c => ({ label: c.name, value: String(c.id), count: c.count })),
  ];

  return (
    <ScreenLayout
      onRefresh={load}
      refreshing={first.loading && list.items.length > 0}
      header={
        <TabHeader
          eyebrow="Microfinance (JLG)"
          title="Customers"
          icon="users"
          right={canAdd ? <AppButton variant="primary" size="sm" icon="userPlus" title="New" onPress={() => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER)} /> : undefined}
        />
      }
      banner={
        <>
          {stage ? (
            <View style={styles.segment}>
              <Callout
                tone="info"
                icon="list"
                title={`Stage ${stage} of 10${list.stage && showing ? ` · ${list.stage.label} · ${list.stage.count}` : ''}`}
                description={centerId && showing ? `${list.total} in this center` : undefined}
                action={{ label: 'All customers', onPress: () => navigation.setParams({ stage: undefined }) }}
              />
            </View>
          ) : (
            <View style={styles.segment}>
              <SegmentedControl small options={SEGMENTS} value={segment} onChange={v => navigation.setParams({ segment: v, status: undefined, stage: undefined })} />
            </View>
          )}
          <View style={styles.search}>
            <SearchBar value={query} onChangeText={setQuery} placeholder="Name, mobile, Voter ID, CUS- / APP- id" />
          </View>
          {stage && showing && list.centers?.length ? (
            <View style={styles.chips}>
              <ChipGroup scroll value={centerId ? String(centerId) : 'all'} onChange={v => setCenterId(v === 'all' ? undefined : Number(v))} options={centerOptions} />
            </View>
          ) : null}
          {segment === 'applications' && !stage ? (
            <View style={styles.chips}>
              <ChipGroup scroll value={filter} onChange={v => setFilter(v as AppFilter)} options={filterOptions} />
            </View>
          ) : null}
        </>
      }>
      {first.error && !list.items.length ? (
        <Callout tone={first.error.status === 0 ? 'warning' : 'danger'} icon="alert" title="Could not load customers" description={first.error.message} action={{ label: 'Retry', onPress: load }} />
      ) : !showing || (first.loading && !list.items.length) ? (
        <SkeletonList />
      ) : !list.items.length ? (
        q ? (
          <EmptyState icon="search" title="No match" description="Try another name, mobile number or id." />
        ) : (
          <EmptyState
            icon="users"
            title={stage ? 'Nobody waits in this stage' : segment === 'applications' ? 'No applications here' : 'No customers yet'}
            description={segment === 'applications' ? 'Applications open after a customer passes the credit check.' : 'Add your first customer to start onboarding.'}
            action={segment === 'onboarding' && canAdd ? { label: 'New customer', icon: 'userPlus', onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER) } : undefined}
          />
        )
      ) : (
        <>
          {list.items.map(r => (
            <LeadCard
              key={r.id}
              name={r.name}
              meta={
                segment === 'applications'
                  ? [{ text: r.application?.applicationNo ?? r.customerNo, link: true }, { text: maskMobile(r.mobile) }]
                  : [{ text: maskMobile(r.mobile) }, { text: r.customerNo, link: true }]
              }
              chip={toChip(r.chip)}
              amount={r.amount ?? undefined}
              product={r.product}
              score={segment === 'onboarding' ? r.score : undefined}
              step={r.step}
              totalSteps={r.totalSteps}
              note={opening === r.id ? 'Opening…' : r.stage}
              date={r.date}
              onPress={() => open(r)}
            />
          ))}
          {hasMoreCustomers(list.nextCursor) ? (
            <AppButton variant="secondary" title="Load more" loading={more.loading} onPress={() => dispatch(customersRequests.fetchMoreCustomers())} />
          ) : null}
        </>
      )}
    </ScreenLayout>
  );
};

export default CustomersScreen;
