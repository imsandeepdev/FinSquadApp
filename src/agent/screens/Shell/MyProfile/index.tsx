import React, { useEffect } from 'react';
import { Linking, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppIcon, AppText, Avatar, Card, Eyebrow, ListRow, ScreenLayout, SkeletonDetail, StatusChip } from '../../../../common/components';
import { responsiveSize as rs } from '../../../../common/res';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { dayAndTimeText } from '../../../../reduxSaga/Helper/auth/authHelper';
import { authRequests } from '../../../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch, useAppSelector } from '../../../../reduxSaga/Store';
import { ProfilePerson } from '../../../../reduxSaga/TypeRequest/auth/authTypes';
import IdCard from '../IdCard';

/** "9810000005" -> "98100 00005". */
const spaced = (mobile: string) => mobile.replace(/^(\d{5})(\d{5})$/, '$1 $2');

/**
 * My branch (More tab, the officer's own card), all from `user` of 1 and 2: who I am, who I report to with Call and Email, the branch office with its
 * place on the map, and this phone. Dark mode, password and log out stay on Settings.
 */
const MyProfileScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const { theme: { themeColor: c } } = useTheme();
  const user = useAppSelector(s => s.auth.user);

  // API 2: the profile as it is now.
  useEffect(() => {
    dispatch(authRequests.fetchMe());
  }, [dispatch]);

  if (!user) return <ScreenLayout title="My profile"><SkeletonDetail /></ScreenLayout>;

  // Every part is the server's: a manager that is null has no card, a mobile or email that is null has no row and no button.
  const p = { mobile: user.mobile ?? null, reportsTo: user.reportsTo ?? null, manager: user.branchManager ?? null, areaManager: user.areaManager ?? null, branchDetail: user.branchDetail ?? null };
  const open = (url: string, cannot: string) => Linking.openURL(url).catch(() => toast.show(cannot, { tone: 'danger' }));
  // The one I report to first; a Branch Manager who is that person is not listed twice.
  const sameBoss = !!p.reportsTo && !!p.manager && p.reportsTo.name === p.manager.name;
  const chain: { person: ProfilePerson; role: string; note: string }[] = [
    ...(p.reportsTo && !sameBoss ? [{ person: p.reportsTo, role: p.reportsTo.role ?? 'Manager', note: 'You report to them' }] : []),
    ...(p.manager ? [{ person: p.manager, role: p.manager.role ?? 'Branch Manager', note: p.reportsTo && !sameBoss ? 'Approves your phone, holds the GRT' : 'You report to them' }] : []),
    ...(p.areaManager ? [{ person: p.areaManager, role: p.areaManager.role ?? 'Area Manager', note: 'If the branch cannot help' }] : []),
  ];
  const office = p.branchDetail;
  const address = office ? [office.address, office.district, office.state, office.pincode].filter(Boolean).join(', ') : '';
  /** One way to reach someone: the icon, what it is, and the value on one line. */
  const way = (icon: 'phone' | 'mail', value: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(8) }}>
      <AppIcon name={icon} size={16} color={c.textMuted} />
      <AppText variant="sm" num numberOfLines={1} style={{ flex: 1 }}>{value}</AppText>
    </View>
  );

  return (
    <ScreenLayout title="My profile" subtitle={[user.branch, user.branchCode].filter(Boolean).join(' · ')}>
      <IdCard user={user} />

      <Eyebrow>My details</Eyebrow>
      <Card padded={false}>
        {p.mobile ? <ListRow icon="phone" tone="success" title={spaced(p.mobile)} subtitle="My mobile" /> : null}
        {user.email ? <ListRow divider={!!p.mobile} icon="mail" tone="info" title={user.email} subtitle="My email" /> : null}
        {user.product ? <ListRow divider icon="briefcase" tone="review" title={user.product.name} subtitle="Work" /> : null}
        {user.products?.length ? <ListRow divider icon="clipboard" tone="warning" title={user.products.map(x => x.name).join(', ')} subtitle="Schemes" /> : null}
      </Card>

      <Eyebrow>Who I report to</Eyebrow>
      {chain.map(({ person, role, note }, i) => (
        // The first one is who the officer reports to: the brand outline marks it.
        <Card key={role} style={[{ gap: rs(12) }, i === 0 && { borderColor: c.appColor, borderWidth: 1.5 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(12) }}>
            <Avatar name={person.name} size={48} />
            <View style={{ flex: 1, gap: rs(2) }}>
              <AppText variant="body" bold numberOfLines={1}>{person.name}</AppText>
              <AppText variant="sm" tone="muted" numberOfLines={1}>{note}</AppText>
            </View>
            <StatusChip size="sm" keepCase label={role} tone={i === 0 ? 'danger' : 'neutral'} />
          </View>
          {person.mobile || person.email ? (
            <>
              <View style={{ gap: rs(6), padding: rs(12), borderRadius: rs(12), backgroundColor: c.surface2 }}>
                {person.mobile ? way('phone', spaced(person.mobile)) : null}
                {person.email ? way('mail', person.email) : null}
              </View>
              {/* Two equal buttons, so Call and Email line up on every card. */}
              <View style={{ flexDirection: 'row', gap: rs(10) }}>
                {person.mobile ? <AppButton size="sm" icon="phone" title="Call" containerStyle={{ flex: 1 }} onPress={() => open(`tel:${person.mobile}`, 'This phone cannot make calls')} /> : null}
                {person.email ? <AppButton size="sm" variant="secondary" icon="mail" title="Email" containerStyle={{ flex: 1 }} onPress={() => open(`mailto:${person.email}`, 'No mail app is set up on this phone')} /> : null}
              </View>
            </>
          ) : (
            <AppText variant="sm" tone="muted">No number or email is saved for them.</AppText>
          )}
        </Card>
      ))}
      {!chain.length ? <Card><AppText variant="sm" tone="muted">No manager is set for your branch yet.</AppText></Card> : null}

      {office ? (
        <>
          <Eyebrow>Branch office</Eyebrow>
          <Card padded={false}>
            <ListRow icon="building" tone="info" title={user.branch} subtitle={address} right={<StatusChip size="sm" keepCase label={user.branchCode} />} />
            {office.latitude != null && office.longitude != null ? (
              <View style={{ padding: rs(14), paddingTop: 0 }}>
                <AppButton
                  size="sm"
                  variant="tonal"
                  icon="mapPin"
                  title="Open in Maps"
                  onPress={() => open(`https://www.google.com/maps/search/?api=1&query=${office.latitude},${office.longitude}`, 'Could not open the map')}
                />
              </View>
            ) : null}
          </Card>
        </>
      ) : null}

      <Eyebrow>This phone</Eyebrow>
      <Card padded={false}>
        <ListRow
          icon="smartphone"
          title={user.phoneModel || 'This phone'}
          subtitle={[user.appVersion ? `App ${user.appVersion}` : null, user.lastLoginAt ? `last login ${dayAndTimeText(user.lastLoginAt)}` : null].filter(Boolean).join(' · ')}
          right={<StatusChip size="sm" label="Approved" tone="success" icon="check" keepCase />}
        />
        <ListRow divider icon="settings" title="Settings" subtitle="Dark mode, password, log out" chevron onPress={() => navigation.navigate(MFI_ROUTES.PROFILE)} />
      </Card>
    </ScreenLayout>
  );
};

export default MyProfileScreen;
