import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { AppButton, AppText, Callout, ChipGroup, EmptyState, Reveal, ScreenLayout, SearchBar, SkeletonList, Handoff, TabHeader } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { centerRequests } from '../../../../reduxSaga/Slice/center/centerSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { useCenterApi } from '../../useStageApi';
import CenterCard from './CenterCard';
import { CenterFilter, FILTERS } from './const';
import { styles } from './styles';

const FILL = { flex: 1 };

/**
 * Centers (tab root, API 22): search, status chips with counts, one card per center. New center opens the form.
 * Route param `filter` (from Home): its first chip. `pick` (from the application hub, stage 4): choose the center for the open customer.
 */
const CentersScreen = () => {
  const navigation = useNavigation<any>();
  const routeParams = useRoute<any>().params;
  const pick = !!routeParams?.pick;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CenterFilter>(routeParams?.filter ?? 'all');
  useEffect(() => {
    if (routeParams?.filter) setFilter(routeParams.filter);
  }, [routeParams]);
  const { theme: { themeColor } } = useTheme();
  const { dispatch, file, center, call } = useCenterApi();
  const branch = useAppSelector(s => s.auth.user?.branch);
  // The button is the server's (menu 94, `buttons`): the branch's staff see this list without it. A server without the menu: as before.
  const canAdd = useAppSelector(st => !st.branch.menu || st.branch.menu.buttons.includes('newCenter'));
  const list = call('fetchCenters');
  /** Pulled to refresh; ends with the call itself, not a callback (callbacks do not run once the agent has left this tab). */
  const [pulled, setPulled] = useState(false);
  const refreshing = pulled && list.loading;
  useEffect(() => {
    if (!list.loading) setPulled(false);
  }, [list.loading]);

  const load = useCallback(() => {
    dispatch(centerRequests.fetchCenters());
  }, [dispatch]);
  useFocusEffect(load);
  const onRefresh = () => {
    setPulled(true);
    dispatch(centerRequests.fetchCenters());
  };

  const q = query.trim().toLowerCase();
  const active = FILTERS.find(f => f.value === filter) ?? FILTERS[0];
  const chips = FILTERS.map(f => ({ label: f.label, value: f.value, count: center.centers.filter(f.match).length }));
  const visible = center.centers.filter(c => active.match(c) && [c.name, c.code, c.village?.name ?? ''].some(v => v.toLowerCase().includes(q)));
  const firstLoad = list.loading && !center.centers.length && !refreshing;
  const params = pick ? { pick: true } : undefined;

  return (
    <ScreenLayout
      scroll={false}
      hideBack={!pick}
      title={pick ? 'Choose a center' : undefined}
      subtitle={pick && file ? `Step 4 of 10 · ${file.customer.name}` : undefined}
      header={
        pick ? undefined : (
          <TabHeader
            eyebrow={branch ?? 'Centers'}
            title="Centers"
            icon="mapPin"
            right={canAdd ? <AppButton variant="primary" size="sm" icon="plus" title="New center" onPress={() => navigation.navigate(MFI_ROUTES.CENTER_FORM)} /> : undefined}
          />
        )
      }>
      <View style={styles.controls}>
        <AppText variant="sm" tone="muted">
          {pick ? 'Pick the center where her group will meet. Its meeting frequency must match the loan.' : 'Pick a center to see its groups'}
        </AppText>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Center, code or village" />
        <View style={styles.chips}>
          <ChipGroup scroll options={chips} value={filter} onChange={v => setFilter(v as CenterFilter)} />
        </View>
        {pick ? <AppButton variant="secondary" icon="plus" title="New center" onPress={() => navigation.navigate(MFI_ROUTES.CENTER_FORM, params)} /> : null}
        {list.error && !list.loading ? (
          <Callout
            tone={list.error.status === 0 ? 'warning' : 'danger'}
            icon="alert"
            title="Could not load the centers"
            description={list.error.message}
            action={{ label: 'Retry', onPress: load }}
          />
        ) : null}
      </View>
      <Handoff style={FILL}>
      <FlatList
        data={firstLoad ? [] : visible}
        keyExtractor={c => String(c.id)}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={themeColor.appColor} colors={[themeColor.appColor]} />}
        ListEmptyComponent={
          firstLoad ? (
            <SkeletonList />
          ) : center.centers.length ? (
            <EmptyState icon="search" title="No centers found" description="Try another name, code or village." />
          ) : (
            <EmptyState icon="mapPin" title="No centers yet" description="Create the first center of your village." />
          )
        }
        renderItem={({ item, index }) => (
          <Reveal index={index}>
            <CenterCard center={item} loanFrequency={pick ? file?.loanApplication?.frequency : undefined} onPress={() => navigation.navigate(MFI_ROUTES.CENTER_DETAIL, { centerId: item.id, ...params })} />
          </Reveal>
        )}
      />
      </Handoff>
    </ScreenLayout>
  );
};

export default CentersScreen;
