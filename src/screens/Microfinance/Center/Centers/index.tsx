import React, { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppText, ChipGroup, EmptyState, Reveal, ScreenLayout, SearchBar, SkeletonList, TabHeader } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useMockLoad } from '../../../../utils/hooks/useMockLoad';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { CENTERS, OFFICER } from '../../mock';
import CenterCard from './CenterCard';
import { CenterFilter, FILTERS } from './const';
import { styles } from './styles';

/** S79 Centers (tab root): search, filter chips with counts, one card per center. New center opens the form. */
const CentersScreen = () => {
  const navigation = useNavigation<any>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CenterFilter>('all');
  const { theme: { themeColor } } = useTheme();
  const { loading, refreshing, onRefresh } = useMockLoad();

  const q = query.trim().toLowerCase();
  const active = FILTERS.find(f => f.value === filter) ?? FILTERS[0];
  const chips = FILTERS.map(f => ({ label: f.label, value: f.value, count: CENTERS.filter(f.match).length }));
  const visible = CENTERS.filter(c => active.match(c) && [c.name, c.code, c.village].some(v => v.toLowerCase().includes(q)));

  return (
    <ScreenLayout
      scroll={false}
      hideBack
      header={
        <TabHeader
          eyebrow={OFFICER.branch}
          title="Centers"
          right={<AppButton variant="primary" size="sm" icon="plus" title="New center" onPress={() => navigation.navigate(MFI_ROUTES.CENTER_FORM)} />}
        />
      }>
      <View style={styles.controls}>
        <AppText variant="sm" tone="muted">Pick a center to see its groups</AppText>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Center, code or village" />
        <View style={styles.chips}>
          <ChipGroup scroll options={chips} value={filter} onChange={v => setFilter(v as CenterFilter)} />
        </View>
      </View>
      <FlatList
        data={loading ? [] : visible}
        keyExtractor={c => c.name}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={themeColor.appColor} colors={[themeColor.appColor]} />}
        ListEmptyComponent={
          loading ? <SkeletonList /> : <EmptyState icon="search" title="No centers found" description="Try another name, code or village." />
        }
        renderItem={({ item, index }) => (
          <Reveal index={index}>
            <CenterCard center={item} onPress={() => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { code: item.code })} />
          </Reveal>
        )}
      />
    </ScreenLayout>
  );
};

export default CentersScreen;
