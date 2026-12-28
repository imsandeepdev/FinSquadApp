import React, { useCallback, useState } from 'react';
import { Linking, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppIcon, AppText, Avatar, BottomSheet, Callout, Card, ListRow, NextStepCard, ScreenLayout, SectionCard, StatusChip,
} from '../../../../components';
import { formatDate } from '../../../../components/AppDatePicker';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { fromApiDate, hasCode, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { dayText } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { formatMoney } from '../../../../utils/format';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { MeetingHistory } from '../../../../reduxSaga/TypeRequest/collect';
import { meetingLine } from '../../../../reduxSaga/Helper/group/groupHelper';
import { applicationLocked } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { centerActions, centerRequests } from '../../../../reduxSaga/Slice/center/centerSlice';
import { groupRequests } from '../../../../reduxSaga/Slice/group/groupSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import FileGate from '../../Onboarding/FileGate';
import { useApiError, useOpenNext } from '../../Onboarding/useOnboarding';
import { useCenterApi } from '../../useStageApi';
import CallButton from '../../CallButton';
import MapPreview from '../MapPreview';
import { getStyles } from './styles';

const NO_GROUPS: never[] = [];

/** "1 active · 2 waiting": waiting = groups that have not passed their GRT yet (groupCount − activeGroupCount). */
const groupsMeta = (all: number, active: number) => [active ? `${active} active` : null, all - active > 0 ? `${all - active} waiting` : null].filter(Boolean).join(' · ') || undefined;

/** Directions to the center in the phone's maps app: the Google Maps app when installed, else the browser (Android and iOS). */
export const directionsUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

const GROUP_TONE: Record<string, 'success' | 'warning' | 'info' | 'danger' | 'neutral'> = {
  Active: 'success',
  'GRT requested': 'warning',
  'GRT scheduled': 'warning',
  'GRT failed': 'danger',
  CGT: 'info',
  Forming: 'neutral',
};

/**
 * Center detail (route param `centerId`): GET /centers/:id (24, with the members of each group), its groups (27) and its past meetings (88).
 * Opened to choose (`pick`), the primary chooses this center for the open customer's loan (PUT /customers/:id/center, 26);
 * once her loan is in this center, it creates (or opens) her group.
 */
const ApiCenterDetail = () => {
  const navigation = useNavigation<any>();
  const { centerId, pick } = useRoute<any>().params as { centerId: number; pick?: boolean };
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, center: state, call } = useCenterApi();
  const groups = useAppSelector(st => st.group.byCenter[centerId] ?? NO_GROUPS);
  const myId = useAppSelector(st => st.auth.user?.id);
  const contact = useAppSelector(st => st.master.lookups?.limits.contact);
  // 88: only this center's answer; a role without collections gets none, and the section is not drawn.
  const past = useAppSelector(st => (st.collect.history?.centerId === centerId ? st.collect.history.items : NO_GROUPS as MeetingHistory['items']));
  const [pastOpen, setPastOpen] = useState<MeetingHistory['items'][number] | null>(null);
  const read = call('fetchCenter');
  const assigning = call('assignCenter');
  const center = state.center?.id === centerId ? state.center : state.centers.find(c => c.id === centerId) ?? null;

  const load = useCallback(() => {
    // A refusal from another center's Choose must not show here.
    dispatch(centerActions.clearApiError('assignCenter'));
    dispatch(centerRequests.fetchCenter(centerId));
    dispatch(groupRequests.fetchCenterGroups(centerId));
    dispatch(collectRequests.fetchMeetingHistory(centerId));
  }, [centerId, dispatch]);
  useFocusEffect(load);

  if (!center) {
    return (
      <FileGate title="Center" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the center" onRetry={load} />
    );
  }

  const customer = file?.customer;
  const inThisCenter = file?.center?.id === centerId;
  const choosing = !!pick && !!file?.loanApplication && !inThisCenter && !file.group && !applicationLocked(file);
  const atGroupStep = inThisCenter && file?.nextAction?.screen === 'GROUP';
  const frequencyClash = hasCode(assigning.error, 'FREQUENCY_MISMATCH') ? assigning.error : null;

  const choose = () =>
    dispatch(
      centerRequests.assignCenter(centerId, {
        onSuccess: res => {
          toast.show(`${customer?.name} joins ${center.name}`);
          openNext(res);
        },
        onError: (e: ApiError) => {
          // A frequency clash shows its own callout with the way out.
          if (!isSessionError(e) && e.code !== 'FREQUENCY_MISMATCH') onApiError(e);
        },
      }),
    );
  const createGroup = () => navigation.navigate(MFI_ROUTES.CREATE_GROUP, { centerId });
  const meetsToday = !!center.nextMeeting?.isToday && center.status === 'Active';
  const hasPlace = center.latitude != null && center.longitude != null;

  let actions: ActionBarAction[];
  let next: string | undefined;
  if (choosing && customer) {
    actions = [{ label: `Choose for ${customer.name.split(' ')[0]}`, icon: 'check', onPress: choose, loading: assigning.loading, disabled: center.status === 'Inactive' }];
    next = 'Group formation in this center';
  } else {
    actions = [{ label: 'Create a group', icon: 'plus', onPress: createGroup, disabled: center.status === 'Inactive' }];
    next = atGroupStep ? `${customer?.name} joins a group here` : undefined;
  }

  return (
    <ScreenLayout
      title={center.name}
      subtitle={`${center.code} · ${center.village?.name ?? ''} · ${center.status}${center.formedOn ? ` since ${formatDate(new Date(center.formedOn))}` : ''}`}
      headerRight={center.status === 'Inactive' || (center.officer && center.officer.id !== myId) ? undefined : [{ icon: 'pen', onPress: () => navigation.navigate(MFI_ROUTES.CENTER_FORM, { centerId }) }]}
      footer={<ActionBar next={next} actions={actions} />}>
      {choosing && customer ? (
        <NextStepCard
          title={`Choose this center for ${customer.name}`}
          description={`Meets ${meetingLine(center)}. Her loan must repay at the same frequency.`}
        />
      ) : atGroupStep ? (
        <NextStepCard title="Next: her group" description="Create a group in this center, or open one that is still forming, and add her." />
      ) : null}

      {frequencyClash ? (
        <Callout
          tone="danger"
          icon="calendar"
          title="Meeting frequency does not match"
          description={frequencyClash.message}
          action={{ label: 'Change the loan frequency', onPress: () => navigation.navigate(MFI_ROUTES.LOAN_APPLICATION) }}
        />
      ) : null}
      {center.status === 'Inactive' ? <Callout tone="warning" icon="alert" description="This center is inactive: no new loans or groups." /> : null}

      <MapPreview
        height={104}
        left={
          <StatusChip
            size="sm"
            keepCase
            icon={center.latitude == null ? 'alert' : center.testLocation ? 'info' : 'mapPin'}
            tone={center.latitude == null || center.testLocation ? 'warning' : 'success'}
            label={center.latitude == null ? 'No GPS saved' : center.testLocation ? 'Test location' : `GPS ±${center.gpsAccuracyM ?? '?'} m`}
          />
        }
      />

      <Card>
        <View style={s.meetingHead}>
          <View style={s.tile}>
            <AppIcon name="calendar" size={20} color={themeColor.primaryLightText} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="sm" bold>{meetingLine(center)}</AppText>
            <AppText variant="xs" tone="muted">{[center.meetingPlace, center.landmark].filter(Boolean).join(' · ')}</AppText>
          </View>
        </View>
        {center.nextMeeting ? (
          <>
            <View style={s.next}>
              <AppText variant="caps" tone="muted">Next meeting</AppText>
              <StatusChip
                label={`${center.nextMeeting.movedFrom ? `${fromApiDate(center.nextMeeting.movedFrom)} → ` : ''}${fromApiDate(center.nextMeeting.date)} · ${center.nextMeeting.time}`}
                tone={center.nextMeeting.movedFrom ? 'warning' : 'info'}
                icon="calendar"
                keepCase
              />
            </View>
            {center.nextMeeting.note ? <AppText variant="caption" tone="muted" style={s.note}>{center.nextMeeting.note}</AppText> : null}
          </>
        ) : null}
        {meetsToday || hasPlace ? (
          // One row of actions: today's meeting (main, crimson) beside Navigate; either alone takes the full width.
          <View style={s.actions}>
            {meetsToday ? (
              <AppButton containerStyle={s.action} variant="primary" icon="userCheck" title="Today’s meeting" onPress={() => navigation.navigate(MFI_ROUTES.CENTER_MEETING, { centerId })} />
            ) : null}
            {hasPlace ? (
              <AppButton
                containerStyle={s.action}
                variant="secondary"
                icon="navigation"
                title="Navigate"
                onPress={() => Linking.openURL(directionsUrl(center.latitude!, center.longitude!)).catch(() => toast.show('Could not open the maps app', { tone: 'warning' }))}
              />
            ) : null}
          </View>
        ) : null}
        {hasPlace && center.testLocation ? <AppText variant="caption" tone="muted" style={s.testNote}>This place was saved by a test build, not by GPS: it may not be the real spot.</AppText> : null}
      </Card>

      {center.officer ? (
        <Card padded={false}>
          <ListRow
            leading={<Avatar name={center.officer.name} size={36} />}
            title={center.officer.name}
            subtitle={`Center officer · ${center.memberCount} members${center.distanceFromBranchKm != null ? ` · ${center.distanceFromBranchKm} km from branch` : ''}`}
          />
        </Card>
      ) : null}
      {center.leader ? (
        <Card padded={false}>
          <ListRow leading={<Avatar name={center.leader.name} size={36} />} title={center.leader.name} subtitle="Center leader" right={center.leader.mobile ? <CallButton phone={center.leader.mobile} hours={contact} /> : undefined} />
        </Card>
      ) : null}
      {center.farFromBranch ? <Callout tone="neutral" icon="info" description="More than 25 km from the branch." /> : null}

      <SectionCard
        title={`Groups · ${groups.length}${center.targetGroups ? ` of ${center.targetGroups}` : ''}`}
        icon="users"
        titleStyle="bold"
        meta={groupsMeta(center.groupCount ?? groups.length, center.activeGroupCount ?? 0)}
        flush>
        {groups.length ? (
          groups.map((g, i) => {
            // 24 `groups[].members`: who is in the group, the role, and whether a loan runs.
            const members = center.groups?.find(x => x.id === g.id)?.members ?? [];
            return (
              <View key={g.id}>
                <ListRow
                  divider={i > 0}
                  title={g.name}
                  subtitle={`${g.code ? `${g.code} · ` : ''}${g.memberCount} members · ${g.statusText ?? g.status}`}
                  icon="users"
                  right={<StatusChip label={g.status} tone={GROUP_TONE[g.status] ?? 'neutral'} size="sm" />}
                  onPress={() => navigation.navigate(MFI_ROUTES.GROUP, { groupId: g.id })}
                />
                {members.length ? (
                  <View style={s.members}>
                    {members.map(m => (
                      <AppText key={m.customerId} variant="xs" tone="muted">
                        <AppText variant="xs" bold>{m.name}</AppText>{` · ${[m.role, m.loanId === null ? 'no loan' : 'loan running'].filter(Boolean).join(' · ')}`}
                      </AppText>
                    ))}
                  </View>
                ) : g.memberCount === 0 ? <AppText variant="xs" tone="muted" style={s.members}>No member assigned yet</AppText> : null}
              </View>
            );
          })
        ) : (
          <AppText variant="sm" tone="muted" style={s.empty}>No groups yet. Create the first one.</AppText>
        )}
      </SectionCard>

      {past.length ? (
        <SectionCard title="Past meetings" icon="calendar" titleStyle="bold" flush meta={`last ${past.length}`}>
          {past.map((p, i) => (
            <ListRow
              key={p.date}
              divider={i > 0}
              icon={p.closed ? 'checkCircle' : 'clock'}
              tone={p.closed ? 'success' : 'neutral'}
              title={dayText(p.date)}
              subtitle={[`${p.present} came`, `${p.absent} absent`, p.closed ? (p.collected === null ? null : `${formatMoney(p.collected)} collected`) : 'not closed'].filter(Boolean).join(' · ')}
              onPress={() => setPastOpen(p)}
            />
          ))}
        </SectionCard>
      ) : null}
      <BottomSheet visible={!!pastOpen} onClose={() => setPastOpen(null)} title={pastOpen ? `Meeting · ${dayText(pastOpen.date)}` : ''} meta={pastOpen ? `${pastOpen.present} came · ${pastOpen.absent} absent` : undefined} maxHeight={0.85}>
        {pastOpen?.groups.map(g => (
          <SectionCard key={g.id} title={g.name} icon="users" titleStyle="bold" flush>
            {g.members.map((m, i) => (
              <ListRow
                key={m.customerId}
                divider={i > 0}
                leading={<Avatar name={m.name} size={32} />}
                title={m.name}
                subtitle={m.role ?? undefined}
                right={<StatusChip size="sm" label={m.present ? 'Came' : 'Absent'} tone={m.present ? 'success' : 'neutral'} />}
              />
            ))}
          </SectionCard>
        ))}
      </BottomSheet>
    </ScreenLayout>
  );
};

export default ApiCenterDetail;
