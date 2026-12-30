import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AppIcon, AppText, AppTextInput, Callout, Card, DenominationCounts, DenominationGrid, NextStepCard, ScreenLayout, StatusChip, denominationTotal,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatMoney, paise } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { denominationsBody, noteCountOf } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import StatRow from '../StatRow';
import { LOCK_NOTE } from './const';
import { getStyles } from './styles';

/** 5 to 200 characters, only when the count differs from the receipts. */
const REASON_MIN = 5;

/**
 * Close the meeting (72). By `noteCount` (28 Dec 2026): HIDDEN shows "Cash with you" and sends no count, no reason is asked;
 * OPTIONAL may count; REQUIRED must. Counting: count the cash, which must equal the officer's own cash receipts of this center today (`cashToCount`), else
 * say why. It cannot be undone; payments after it count as late. Back while it saves: the answer does not move the app.
 */
const ApiCloseMeeting: React.FC<{ centerId: number }> = ({ centerId }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchMeeting');
  const saving = call('closeMeeting').loading;
  const meeting = collect.meeting?.centerId === centerId ? collect.meeting : null;
  const [counts, setCounts] = useState<DenominationCounts>({});
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [notesError, setNotesError] = useState('');

  useEffect(() => {
    if (!meeting) dispatch(collectRequests.fetchMeeting(centerId));
    // Once: the meeting screen below already holds it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!meeting) {
    return (
      <FileGate title="Close meeting" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the meeting" onRetry={() => dispatch(collectRequests.fetchMeeting(centerId))} />
    );
  }

  const toCount = meeting.cashToCount ?? 0;
  const counted = denominationTotal(counts);
  const noteCount = noteCountOf(meeting);
  // Nothing counted when counting is off, or optional and left empty: the receipts are then the cash.
  const countedAny = noteCount !== 'HIDDEN' && (noteCount === 'REQUIRED' || Object.keys(denominationsBody(counts)).length > 0);
  const diff = countedAny ? (paise(counted) - paise(toCount)) / 100 : 0;
  const text = reason.trim();
  const closed = !!meeting.closing;
  const blocker = closed
    ? undefined
    : !meeting.canClose ? 'Mark everyone present or absent first'
    : diff !== 0 && text.length < REASON_MIN ? `Say why the count is ${diff < 0 ? 'short' : 'over'} (${REASON_MIN} to 200 characters)`
    : undefined;

  const close = () =>
    dispatch(
      collectRequests.closeMeeting(
        { centerId, body: { denominations: countedAny ? denominationsBody(counts) : {}, ...(diff !== 0 ? { reason: text } : {}) } },
        {
          onSuccess: res => {
            toast.show(res.repeated ? 'The meeting was already closed' : 'Meeting closed');
            navigation.goBack();
          },
          onError: e => {
            if (isSessionError(e)) return;
            // CASH_TALLY_MISMATCH: a new receipt may have come; the meeting is read again (saga) and the count stays.
            if (e.fields?.reason) setReasonError(e.fields.reason);
            if (e.fields?.denominations) setNotesError(e.fields.denominations);
            toast.show(e.fields?.reason ? 'Count again, or say why it differs' : e.message, { tone: 'danger' });
          },
        },
      ),
    );

  return (
    <ScreenLayout
      title="Close meeting"
      subtitle={`${meeting.name} · ${meeting.code}`}
      footer={
        closed ? (
          <ActionBar actions={[{ label: 'Deposit cash', icon: 'wallet', onPress: () => navigation.navigate(MFI_ROUTES.CASH) }]} />
        ) : (
          <ActionBar next="Deposit the cash" hint={blocker} actions={[{ label: 'Close meeting', icon: 'lock', disabled: !!blocker || saving, loading: saving, onPress: close }]} />
        )
      }>
      <NextStepCard
        state={closed ? 'done' : 'now'}
        title={closed ? 'This meeting is closed' : !countedAny ? 'Close the meeting' : diff === 0 ? 'Cash matches · close the meeting' : 'Count the cash in hand'}
        description={closed ? 'Deposit the cash next.' : noteCount === 'HIDDEN' ? `Cash with you: ${formatMoney(toCount)} of cash receipts here today.` : `Count every note and coin. It must match your ${formatMoney(toCount)} of cash receipts here today.`}
      />

      <Card padded={false}>
        <View style={s.summary}>
          <View style={s.between}>
            <AppText variant="caps" tone="muted">Collected</AppText>
            <AppText variant="sm" tone="muted" num>{`due ${formatMoney(meeting.due)}`}</AppText>
          </View>
          <AppText variant="title" num>{formatMoney(meeting.collected)}</AppText>
        </View>
        {meeting.byMode ? (
          <StatRow
            items={[
              { label: 'Cash', value: formatMoney(meeting.byMode.cash) },
              { label: 'UPI', value: formatMoney(meeting.byMode.upi) },
              { label: 'Autopay', value: formatMoney(meeting.byMode.autopay) },
            ]}
          />
        ) : null}
        <View style={s.counts}>
          <AppText variant="sm" num>{`Paid ${meeting.paid} of ${meeting.loans}`}</AppText>
          <AppText variant="sm" num>{`Partial ${meeting.partial}`}</AppText>
          <AppText variant="sm" num>{`Not paid ${meeting.notPaid ?? 0}`}</AppText>
          <AppText variant="sm" num>{`Absent ${meeting.absent}`}</AppText>
        </View>
      </Card>

      {closed ? null : (
        <>
          {noteCount === 'REQUIRED' ? null : (
            <Card style={s.tally}>
              <View style={s.between}>
                <View style={s.inline}>
                  <AppIcon name="wallet" size={18} color={themeColor.textMuted} />
                  <AppText variant="h2">Cash with you</AppText>
                </View>
                <AppText variant="h2" num>{formatMoney(toCount)}</AppText>
              </View>
              {noteCount === 'HIDDEN' && meeting.cashByOthers ? (
                <AppText variant="xs" tone="muted" num>{`${formatMoney(meeting.cashByOthers)} taken by another officer is with them, not here.`}</AppText>
              ) : null}
            </Card>
          )}
          {noteCount === 'HIDDEN' ? null : (
          <Card style={s.tally}>
            <View style={s.between}>
              <View style={s.inline}>
                <AppIcon name="wallet" size={18} color={themeColor.textMuted} />
                <AppText variant="h2">{noteCount === 'OPTIONAL' ? 'Count the cash (optional)' : 'Count the cash'}</AppText>
              </View>
              {!countedAny ? null : <StatusChip label={diff === 0 ? 'Matches' : diff < 0 ? `${formatMoney(-diff)} short` : `${formatMoney(diff)} over`} tone={diff === 0 ? 'success' : 'danger'} icon={diff === 0 ? 'check' : 'alert'} size="sm" keepCase />}
            </View>
            <DenominationGrid
              counts={counts}
              onChange={c => {
                setCounts(c);
                setNotesError('');
              }}
              notes={meeting.notes}
            />
            {notesError ? <AppText variant="xs" tone="danger">{notesError}</AppText> : null}
            <View style={s.between}>
              <AppText variant="sm" num>{`Counted ${formatMoney(counted)}`}</AppText>
              <AppText variant="sm" num>{`Your cash receipts ${formatMoney(toCount)}`}</AppText>
            </View>
            {meeting.cashByOthers ? (
              <AppText variant="xs" tone="muted" num>{`${formatMoney(meeting.cashByOthers)} taken by another officer is counted by them, not here.`}</AppText>
            ) : null}
          </Card>
          )}
          {diff > 0 ? (
            // More cash than receipts: that money is on no loan. Counting saves no payment (72).
            <Callout
              tone="danger"
              icon="alert"
              title={`${formatMoney(diff)} has no receipt, so it is on no loan`}
              description="Counting here saves no payment. Take the payment on the member's loan first, then count again."
              action={{ label: 'Back to the meeting', onPress: () => navigation.goBack() }}
            />
          ) : null}
          {diff !== 0 ? (
            <AppTextInput
              title="Why does the count differ?"
              required
              placeholder="The branch reads this"
              maxLength={200}
              value={reason}
              onChangeText={t => {
                setReason(t);
                setReasonError('');
              }}
              isError={!!reasonError}
              errorMessage={reasonError}
            />
          ) : null}
          <View style={s.lockNote}>
            <AppIcon name="lock" size={18} color={themeColor.textMuted} />
            <AppText variant="xs" tone="muted" style={s.lockText}>{`Closing cannot be undone, and attendance cannot change after it. ${LOCK_NOTE}`}</AppText>
          </View>
        </>
      )}
    </ScreenLayout>
  );
};

export default ApiCloseMeeting;
