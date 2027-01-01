import React, { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { AppIcon, AppText, Avatar, CountBadge, Eyebrow, IconName, ListCard, ScreenLayout } from '../../../../common/components';
import { formatMoney } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { ICONS } from '../../../../common/components/AppIcon/icons';
import { menuItems } from '../../../../reduxSaga/Helper/branch/branchHelper';
import { AGENT_SCREEN, staffRoute } from '../../../../staff/nav';
import { STAFF_BY_KEY } from '../../../../staff/routes';
import { TABS } from '../../const';
import QuickActions from '../Home/QuickActions';
import { MenuItem, ROLE_VIEWS, SHORTCUTS, Target, sections } from './const';
import PasswordSheet from './PasswordSheet';
import { getStyles } from './styles';

/** More tab: who is logged in with their numbers, shortcuts to the money, then every other screen by section. */
const MoreScreen = () => {
  const navigation = useNavigation<any>();
  const toast = useToast();
  const dispatch = useAppDispatch();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const user = useAppSelector(st => st.auth.user);
  const home = useAppSelector(st => st.home.data);
  const cash = useAppSelector(st => st.collect.cash);
  const [changing, setChanging] = useState(false);
  // 30 Dec 2026: a right given on the panel brings its line here by itself (menu, API 94), as "Business leads" does.
  // The lines that are the agent's own screens already stand below.
  const menu = useAppSelector(st => st.branch.menu);
  const branchLines = menuItems(menu).filter(i => !(i.key in AGENT_SCREEN)).map(i => {
    const known = !!i.list || i.key in STAFF_BY_KEY;
    return {
      icon: (i.icon && i.icon in ICONS ? i.icon : 'folder') as IconName,
      title: i.label,
      subtitle: known ? i.about ?? undefined : 'Update the app to open this',
      right: i.waiting ? <CountBadge value={i.waiting} /> : undefined,
      chevron: known && !i.waiting,
      onPress: () => (i.list ? navigation.navigate(staffRoute('list'), { key: i.key, label: i.label }) : known ? navigation.navigate(staffRoute(i.key)) : toast.show('Update the app to open this', { tone: 'info' })),
    };
  });

  // The cash card is the officer's own number: read it fresh each time the tab opens.
  useFocusEffect(useCallback(() => {
    dispatch(collectRequests.fetchCash());
  }, [dispatch]));

  const open = (t: Target) =>
    'tab' in t
      ? navigation.navigate('MainApp', { screen: t.tab, params: t.params })
      : navigation.navigate(t.route, t.params);

  const rows = (items: MenuItem[]) =>
    items.map(({ to, count, soon, password, ...m }) => ({
      ...m,
      right: count ? <CountBadge value={count} /> : undefined,
      chevron: !count,
      onPress: to ? () => open(to) : password ? () => setChanging(true) : soon ? () => toast.show(soon, { tone: 'info' }) : undefined,
    }));

  const stats: { label: string; value: string; to: Target }[] = [
    { label: 'Centers', value: home ? String(home.centers.length) : '–', to: { tab: TABS.CENTERS } },
    { label: 'In progress', value: home ? String(home.stages.reduce((n, st) => n + st.count, 0)) : '–', to: { tab: TABS.CUSTOMERS } },
    { label: 'Cash in hand', value: cash ? formatMoney(Math.max(0, cash.cashInHand)) : '–', to: SHORTCUTS[1].to },
  ];
  const tags: { icon: IconName; label: string }[] = [
    ...(user?.product ? [{ icon: 'users' as const, label: user.product.name }] : []),
    ...(user?.empCode ? [{ icon: 'user' as const, label: user.empCode }] : []),
    ...(user?.branchCode ? [{ icon: 'mapPin' as const, label: user.branchCode }] : []),
  ];

  return (
    <ScreenLayout
      inkStatusBar
      header={
        <View style={s.header}>
          <AppText variant="xs" style={s.eyebrow}>Account & tools</AppText>
          <AppText variant="display" style={s.title}>More</AppText>
        </View>
      }
      heroCompact={[user?.name, ...stats.map(st => `${st.value} ${st.label}`)].filter(Boolean).join(' · ')}
      hero={
        <View style={s.hero}>
          <View style={s.orbBig} />
          <View style={s.orbSmall} />
          <Pressable style={s.who} accessibilityRole="button" accessibilityLabel="Open my profile" onPress={() => navigation.navigate(MFI_ROUTES.MY_PROFILE)}>
            <View style={s.ring}>
              <Avatar name={user?.name ?? ''} size={64} chrome />
            </View>
            <View style={s.whoText}>
              <AppText numberOfLines={1} style={s.name}>{user?.name}</AppText>
              <AppText variant="sm" numberOfLines={1} style={s.muted}>{user?.role}</AppText>
              <AppText variant="xs" numberOfLines={1} style={s.muted}>{user?.branch}</AppText>
            </View>
            <View style={s.profilePill}>
              <AppText variant="sm" bold style={s.profilePillText}>Profile</AppText>
              <AppIcon name="chevRight" size={16} color={themeColor.ink} />
            </View>
          </Pressable>
          {tags.length ? (
            <View style={s.tags}>
              {tags.map(t => (
                <View key={t.label} style={s.tag}>
                  <AppIcon name={t.icon} size={14} color={themeColor.inkMuted} />
                  <AppText variant="xs" bold style={s.tagText}>{t.label}</AppText>
                </View>
              ))}
            </View>
          ) : null}
          <View style={s.stats}>
            {stats.map((st, i) => (
              <Pressable key={st.label} style={[s.stat, i > 0 && s.statDivider]} accessibilityRole="button" accessibilityLabel={`${st.label}: ${st.value}`} onPress={() => open(st.to)}>
                <AppText variant="h" num style={s.statValue}>{st.value}</AppText>
                <AppText variant="caption" style={s.muted}>{st.label}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      }>
      <QuickActions tinted items={SHORTCUTS.map(sc => ({ label: sc.label, icon: sc.icon, tone: sc.tone, onPress: () => open(sc.to) }))} />

      {branchLines.length ? (
        <View style={s.section}>
          <Eyebrow>Branch work</Eyebrow>
          <ListCard items={branchLines} />
        </View>
      ) : null}

      {sections(home).map(sec => (
        <View key={sec.title} style={s.section}>
          <Eyebrow>{sec.title}</Eyebrow>
          <ListCard items={rows(sec.items)} />
        </View>
      ))}

      <View style={s.section}>
        <Eyebrow>Role views (demo)</Eyebrow>
        <ListCard items={rows(ROLE_VIEWS)} />
        <AppText variant="caption" tone="muted">Shown only with that role in the real app. Same app, different screens.</AppText>
      </View>

      <View style={s.footer}>
        <AppText variant="caption" tone="muted">{['LoanSetu Agent', user?.appVersion ? `v${user.appVersion}` : null].filter(Boolean).join(' · ')}</AppText>
        {user?.phoneModel ? <AppText variant="caption" tone="subtle">{`This phone: ${user.phoneModel}`}</AppText> : null}
      </View>
      <PasswordSheet visible={changing} onClose={() => setChanging(false)} />
    </ScreenLayout>
  );
};

export default MoreScreen;
