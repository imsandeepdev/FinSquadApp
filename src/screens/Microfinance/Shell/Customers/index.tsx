import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  AppButton, ChipGroup, EmptyState, ScreenLayout, SearchBar, SegmentedControl, SkeletonList, TabHeader,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { useMockLoad } from '../../../../utils/hooks/useMockLoad';
import LeadCard from './LeadCard';
import { APPLICATIONS, APPLICATION_PRODUCT, FILTERS, ONBOARDING, SEGMENTS } from './const';
import { styles } from './styles';
import { AppFilter, Segment } from './types';

/**
 * Customers tab with two segments. Route param `segment` ('onboarding' default | 'applications')
 * is the single source of truth, so More > Applications can open the second one.
 */
const CustomersScreen = () => {
  const navigation = useNavigation<any>();
  const segment: Segment = useRoute<any>().params?.segment === 'applications' ? 'applications' : 'onboarding';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<AppFilter>('all');
  const { loading, refreshing, onRefresh } = useMockLoad();

  const q = query.trim().toLowerCase();
  const onboarding = ONBOARDING.filter(r => r.search.includes(q));
  const applications = APPLICATIONS.filter(r => filter === 'all' || r.filter === filter);
  const filterOptions = FILTERS.map(f => ({
    ...f,
    count: f.value === 'all' ? APPLICATIONS.length : APPLICATIONS.filter(r => r.filter === f.value).length,
  }));

  return (
    <ScreenLayout
      onRefresh={onRefresh}
      refreshing={refreshing}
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
      {loading ? (
        <SkeletonList />
      ) : segment === 'onboarding' ? (
        onboarding.length ? (
          onboarding.map(r => (
            <LeadCard
              key={r.key}
              name={r.name}
              meta={[{ text: maskMobile(r.mobile) }, { text: r.id, link: true }]}
              chip={r.chip}
              amount={r.amount}
              product={r.product}
              score={r.score}
              step={r.step}
              note={r.stage}
              date={r.date}
              onPress={() => navigation.navigate(r.route, r.params)}
            />
          ))
        ) : (
          <EmptyState icon="search" title="No match" description="Try another name, mobile number or id." />
        )
      ) : (
        applications.map(r => (
          <LeadCard
            key={r.key}
            name={r.name}
            meta={[{ text: r.appId, link: true }, { text: r.group }]}
            chip={r.chip}
            amount={r.amount}
            product={APPLICATION_PRODUCT}
            step={r.step}
            note={r.next}
            onPress={() => navigation.navigate(r.route, r.params)}
          />
        ))
      )}
    </ScreenLayout>
  );
};

export default CustomersScreen;
