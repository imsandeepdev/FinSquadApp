import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  AppButton, Callout, ChipGroup, EmptyState, ScreenLayout, SearchBar, SegmentedControl, SkeletonList, TabHeader,
} from '../../../../components';
import { ICONS, IconName } from '../../../../components/AppIcon/icons';
import { StatusChipProps } from '../../../../components/StatusChip';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { useToast } from '../../../../utils/provider/toastProvider';
import { hasMoreCustomers, targetForCustomer } from '../../../../reduxSaga/Helper/customersHelper';
import { callState } from '../../../../reduxSaga/Slice/apiStatus';
import { customersRequests } from '../../../../reduxSaga/Slice/customersSlice';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboardingSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { CustomerChip, CustomerListItem } from '../../../../reduxSaga/TypeRequest/customersTypes';
import LeadCard from './LeadCard';
import { FILTERS, SEGMENTS } from './const';
import { styles } from './styles';
import { AppFilter, Segment } from './types';

const PAGE = 20;
const SEARCH_DELAY_MS = 350;
const TONES = ['success', 'warning', 'danger', 'info', 'neutral', 'brand'];

/** Server chip ({ label, tone, icon }) to a StatusChip; unknown tones / icons fall back safely. */
const toChip = (chip: CustomerChip): StatusChipProps => ({
  label: chip.label,
  tone: (TONES.includes(chip.tone) ? chip.tone : 'neutral') as StatusChipProps['tone'],
  icon: chip.icon in ICONS ? (chip.icon as IconName) : undefined,
});

/**
 * Customers tab (GET /mobile/customers). Route param `segment` ('onboarding' default | 'applications') picks
 * the tab; search (q) on Onboarding, status chips with counts on Applications; Load more pages with nextCursor.
 * Tapping a card opens the screen the server names for it, with that customer's file loaded.
 */
const CustomersScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const segment: Segment = useRoute<any>().params?.segment === 'applications' ? 'applications' : 'onboarding';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AppFilter>('all');
  const [opening, setOpening] = useState<number | null>(null);
  const list = useAppSelector(s => s.customers);
  const first = callState(list.status, 'fetchCustomers');
  const more = callState(list.status, 'fetchMoreCustomers');

  const q = query.trim();
  const load = useCallback(() => {
    dispatch(customersRequests.fetchCustomers(
      segment === 'applications' ? { segment, status: filter, limit: PAGE } : { segment, q: q || undefined, limit: PAGE },
    ));
  }, [dispatch, segment, filter, q]);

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

  const open = (item: CustomerListItem) => {
    setOpening(item.id);
    dispatch(onboardingRequests.getCustomer(item.id, {
      onSuccess: file => {
        setOpening(null);
        const { route, params } = targetForCustomer(item, file);
        navigation.navigate(route, params);
      },
      onError: e => {
        setOpening(null);
        toast.show(e.message, { tone: 'danger' });
      },
    }));
  };

  const filterOptions = FILTERS.map(f => ({ ...f, count: list.counts?.[f.value] }));
  // The list in the store may belong to the other tab until the new one answers.
  const showing = list.query.segment === segment || (segment === 'onboarding' && !list.query.segment);

  return (
    <ScreenLayout
      onRefresh={load}
      refreshing={first.loading && list.items.length > 0}
      header={
        <TabHeader
          eyebrow="Microfinance (JLG)"
          title="Customers"
          right={<AppButton variant="primary" size="sm" icon="userPlus" title="New" onPress={() => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER)} />}
        />
      }
      banner={
        <>
          <View style={styles.segment}>
            <SegmentedControl small options={SEGMENTS} value={segment} onChange={v => navigation.setParams({ segment: v })} />
          </View>
          {segment === 'onboarding' ? (
            <View style={styles.search}>
              <SearchBar value={query} onChangeText={setQuery} placeholder="Name, mobile, Voter ID, CUS- / APP- id" />
            </View>
          ) : (
            <View style={styles.chips}>
              <ChipGroup scroll value={filter} onChange={v => setFilter(v as AppFilter)} options={filterOptions} />
            </View>
          )}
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
            title={segment === 'applications' ? 'No applications here' : 'No customers yet'}
            description={segment === 'applications' ? 'Applications open after a customer passes the credit check.' : 'Add your first customer to start onboarding.'}
            action={segment === 'onboarding' ? { label: 'New customer', icon: 'userPlus', onPress: () => navigation.navigate(MFI_ROUTES.NEW_CUSTOMER) } : undefined}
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
