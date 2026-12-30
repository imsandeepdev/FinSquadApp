import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Card, ChipGroup, EmptyState, ScreenLayout, SearchBar, SkeletonList } from '../../../../common/components';
import { useMockLoad } from '../../../../common/utils/hooks/useMockLoad';
import { CENTERS } from '../../mock';
import WorklistRow from './WorklistRow';
import { WORKLISTS } from './const';
import { styles } from './styles';

/** Route param `stage`: awaiting_credit (default) | kyc_pending | grt_today. */
const WorklistScreen = () => {
  const navigation = useNavigation<any>();
  const stage: string | undefined = useRoute<any>().params?.stage;
  const list = WORKLISTS[stage ?? ''] ?? WORKLISTS.awaiting_credit;

  const [query, setQuery] = useState('');
  const [center, setCenter] = useState('all');
  const { loading, refreshing, onRefresh } = useMockLoad();

  const centerChips = Array.from(new Set(list.rows.map(r => r.center))).map(code => ({
    value: code,
    label: CENTERS.find(c => c.code === code)?.name ?? code,
    count: list.rows.filter(r => r.center === code).length,
  }));

  const q = query.trim().toLowerCase();
  const rows = list.rows.filter(
    r =>
      (center === 'all' || r.center === center) &&
      (!q || `${r.name} ${r.ref} ${r.mobile ?? ''}`.toLowerCase().includes(q)),
  );

  return (
    <ScreenLayout
      title={list.title}
      subtitle={`${list.rows.length} ${list.unit} · Microfinance`}
      onRefresh={onRefresh}
      refreshing={refreshing}
      banner={
        <>
          <View style={styles.search}>
            <SearchBar value={query} onChangeText={setQuery} placeholder="Name, mobile, CUS- / APP- id" />
          </View>
          <View style={styles.chips}>
            <ChipGroup scroll value={center} onChange={setCenter} options={[{ label: 'All centers', value: 'all' }, ...centerChips]} />
          </View>
        </>
      }>
      {loading ? (
        <SkeletonList />
      ) : rows.length ? (
        <Card padded={false}>
          {rows.map((r, i) => (
            <WorklistRow key={r.name} row={r} divider={i > 0} onPress={() => navigation.navigate(r.route, r.params)} />
          ))}
        </Card>
      ) : (
        <EmptyState icon="search" title="No match" description="Try another name, mobile number or id." />
      )}
    </ScreenLayout>
  );
};

export default WorklistScreen;
