import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppDatePicker, AppDropdown, AppIcon, AppText, AppTextInput, Callout, FieldRow, ScreenLayout,
  SectionCard, Stepper,
} from '../../../../common/components';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { GpsFix, getLocation, placeFlags } from '../../../../common/utils/location';
import { fromApiDate, isSessionError, toApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { frequencyFixed, gpsAccurateEnough } from '../../../../reduxSaga/Helper/group/groupHelper';
import { centerRequests } from '../../../../reduxSaga/Slice/center/centerSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { Center, CenterBody } from '../../../../reduxSaga/TypeRequest/center/centerTypes';
import { stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { leaveForm, missingHint, useDirty } from '../../Onboarding/hooks';
import SaveError from '../../Onboarding/SaveError';
import { useFormError } from '../../Onboarding/useOnboarding';
import { useCenterApi } from '../../useStageApi';
import MapPreview from '../MapPreview';
import { CenterFormValues, DAYS, FREQUENCIES, INITIAL_FORM, MEETING_FIELDS, TIMES, WEEKS } from './const';
import { getStyles } from './styles';

type Step = 'place' | 'meeting';

const formOf = (c: Center): CenterFormValues => ({
  ...INITIAL_FORM,
  name: c.name,
  villageId: String(c.village?.id ?? ''),
  meetingPlace: c.meetingPlace ?? '',
  landmark: c.landmark ?? '',
  frequency: c.meetingFrequency,
  day: String(c.meetingDay),
  time: c.meetingTime,
  week: String(c.weekOfMonth ?? 1),
  anchorDate: fromApiDate(c.meetingAnchorDate),
  targetGroups: c.targetGroups ?? INITIAL_FORM.targetGroups,
});

/**
 * Center formation as two steps of one screen: `place` (GPS, village, meeting place) then `meeting` (schedule, target groups).
 * New: POST /centers (23). Route param `centerId`: edit with PUT /centers/:id (25, its officer only).
 * The GPS fix must be within ±100 m; a mock-location phone is refused. An edit keeps the center's own spot unless re-captured.
 */
const CenterFormScreen = () => {
  const editId: number | undefined = useRoute<any>().params?.centerId;
  const { dispatch, center, call } = useCenterApi();
  const ready = editId === undefined || center.center?.id === editId;
  const read = call('fetchCenter');

  useEffect(() => {
    if (!ready) dispatch(centerRequests.fetchCenter(editId));
  }, [dispatch, editId, ready]);

  return ready ? (
    <CenterForm />
  ) : (
    <FileGate
      title="Edit center"
      loading={read.loading || !read.error}
      error={read.error}
      errorTitle="Could not load the center"
      onRetry={() => dispatch(centerRequests.fetchCenter(editId))}
    />
  );
};

const CenterForm = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editId: number | undefined = route.params?.centerId;
  const pick = !!route.params?.pick;
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { formError, report, clearFormError } = useFormError();
  const { dispatch, center, call } = useCenterApi();
  const editing = editId != null && center.center?.id === editId ? center.center : null;
  const saving = call(editId != null ? 'updateCenter' : 'createCenter');
  const villagesCall = call('fetchVillages');

  const [step, setStep] = useState<Step>('place');
  const [form, setForm] = useState<CenterFormValues>(editing ? formOf(editing) : INITIAL_FORM);
  const [gps, setGps] = useState<GpsFix | null>(
    editing?.latitude != null && editing.longitude != null
      ? { latitude: editing.latitude, longitude: editing.longitude, accuracy: editing.gpsAccuracyM ?? 0, mocked: false }
      : null,
  );
  const fixedFrequency = frequencyFixed(editing);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const { allowLeave } = useDiscardGuard(useDirty(form));

  const capture = () => {
    setCapturing(true);
    setGpsError(null);
    getLocation()
      .then(fix => {
        setGps(fix);
        if (!gpsAccurateEnough(fix.accuracy)) setGpsError(`GPS is ±${fix.accuracy} m · needs ±100 m. Step outside and re-capture.`);
      })
      .catch((e: Error) => setGpsError(e.message))
      .finally(() => setCapturing(false));
  };

  useEffect(() => {
    if (!center.villages.length) dispatch(centerRequests.fetchVillages());
    if (!gps) capture();
    // Once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (patch: Partial<CenterFormValues>) => setForm(f => ({ ...f, ...patch }));
  const field = (k: string) => serverError?.fields?.[k];
  const villageOptions = center.villages.map(v => ({ label: `${v.name} · ${v.pincode}`, value: String(v.id) }));
  const blank =
    missingHint([['Center name', form.name], ['Village', form.villageId], ['Meeting place', form.meetingPlace]]) ??
    (!gps ? 'Capture the GPS first' : !gpsAccurateEnough(gps.accuracy) ? 'GPS must be within ±100 m' : undefined);
  const meetingBlank = form.frequency === 'FORTNIGHTLY' && !form.anchorDate ? 'Choose the first meeting date' : undefined;

  const body = (): CenterBody => ({
    name: form.name.trim(),
    villageId: Number(form.villageId),
    meetingPlace: form.meetingPlace.trim(),
    ...(form.landmark.trim() ? { landmark: form.landmark.trim() } : {}),
    meetingFrequency: form.frequency,
    meetingDay: Number(form.day),
    meetingTime: form.time,
    ...(form.frequency === 'MONTHLY' ? { weekOfMonth: Number(form.week) } : {}),
    ...(form.frequency === 'FORTNIGHTLY' ? { meetingAnchorDate: toApiDate(form.anchorDate) } : {}),
    latitude: gps!.latitude,
    longitude: gps!.longitude,
    gpsAccuracyM: gps!.accuracy,
    // A real fix says so too (isMockLocation: false), as before.
    ...(gps!.mocked ? placeFlags(true) : { isMockLocation: false }),
    targetGroups: form.targetGroups,
  });

  const save = () => {
    setServerError(null);
    clearFormError();
    const callbacks = {
      onSuccess: (c: Center) => {
        allowLeave();
        toast.show(editId != null ? 'Center updated' : `Center created · ${c.code}`);
        leaveForm(navigation, MFI_ROUTES.CENTER_DETAIL, { centerId: c.id, ...(pick ? { pick: true } : {}) });
      },
      onError: (e: ApiError) => {
        if (isSessionError(e)) return;
        // CENTER_NAME_TAKEN has no `fields`: it belongs under the name all the same.
        const err = e.code === 'CENTER_NAME_TAKEN' && !e.fields ? { ...e, fields: { name: e.message } } : e;
        setServerError(err);
        const first = Object.keys(err.fields ?? {})[0];
        if (first) setStep(MEETING_FIELDS.includes(first) ? 'meeting' : 'place');
        if (e.code === 'MOCK_LOCATION') setGpsError(e.message);
        // MOCK_LOCATION is already shown at the GPS row.
        if (!first) report(e, e.code === 'MOCK_LOCATION');
      },
    };
    if (editId != null) dispatch(centerRequests.updateCenter({ centerId: editId, body: body() }, callbacks));
    else dispatch(centerRequests.createCenter(body(), callbacks));
  };

  const actions: ActionBarAction[] =
    step === 'place'
      ? [{ label: 'Next: meeting', disabled: !!blank, onPress: () => setStep('meeting') }]
      : [
          { label: 'Back', onPress: () => setStep('place') },
          { label: editId != null ? 'Save center' : 'Create center', onPress: save, loading: saving.loading, disabled: !!blank || !!meetingBlank },
        ];

  const gpsLine = capturing ? 'Capturing GPS…' : gps ? `GPS captured · ±${gps.accuracy} m` : 'No GPS yet';
  return (
    <ScreenLayout
      key={step} // remount so each step starts at the top
      title={editId != null ? 'Edit center' : 'Center formation'}
      // The step bar only when choosing a center for a customer's loan (`pick`); from the Centers menu there is none.
      subtitle={`${pick ? `Step ${STEP.center} of 10 · ` : ''}${step === 'place' ? 'Village center' : form.name || 'Meeting'}`}
      stage={pick ? stageProps(STEP.center) : undefined}
      closeIcon
      footer={
        <ActionBar
          actions={actions}
          hint={formError ? <SaveError error={formError} onClose={clearFormError} /> : step === 'place' ? blank : meetingBlank ?? (serverError?.fields ? Object.values(serverError.fields)[0] : undefined)}
          next={step === 'meeting' ? 'Center detail · its groups' : undefined}
        />
      }>
      {step === 'place' ? (
        <>
          <MapPreview
            left={
              <View style={s.gps}>
                <AppIcon
                  name={gps && gpsAccurateEnough(gps.accuracy) ? 'checkCircle' : 'alert'}
                  size={18}
                  color={gps && gpsAccurateEnough(gps.accuracy) ? themeColor.tone.success.solid : themeColor.tone.warning.fg}
                />
                <AppText variant="sm" bold>{gpsLine}</AppText>
              </View>
            }
            right={<AppButton variant="secondary" size="sm" icon="locate" title="Re-capture" onPress={capture} loading={capturing} />}
          />
          {gpsError ? <Callout tone="warning" icon="alert" description={gpsError} /> : null}
          {villagesCall.error && !center.villages.length ? (
            <Callout
              tone="danger"
              icon="alert"
              title="Could not load the villages"
              description={villagesCall.error.message}
              action={{ label: 'Retry', onPress: () => dispatch(centerRequests.fetchVillages()) }}
            />
          ) : null}
          <SectionCard title="Center" icon="mapPin" bodyStyle={s.body}>
            <AppTextInput
              title="Center name"
              maxLength={200}
              required
              placeholder="e.g. Rampur Mahila"
              value={form.name}
              onChangeText={name => set({ name })}
              isError={!!field('name')}
              errorMessage={field('name')}
            />
            <AppDropdown
              title="Village *"
              sheetTitle="Village"
              value={form.villageId}
              options={villageOptions}
              onSelect={villageId => set({ villageId })}
              searchable
              isError={!!field('villageId')}
              errorMessage={field('villageId')}
            />
            <AppTextInput
              title="Meeting place"
              maxLength={300}
              required
              placeholder="e.g. Panchayat bhawan"
              value={form.meetingPlace}
              onChangeText={meetingPlace => set({ meetingPlace })}
              isError={!!field('meetingPlace')}
              errorMessage={field('meetingPlace')}
            />
            <AppTextInput title="Landmark" optional maxLength={300} value={form.landmark} onChangeText={landmark => set({ landmark })} isError={!!field('landmark')} errorMessage={field('landmark')} />
          </SectionCard>
        </>
      ) : (
        <SectionCard title="Meeting" icon="calendar" bodyStyle={s.body}>
          <FieldRow>
            <AppDropdown
              title="Frequency *"
              sheetTitle="Frequency"
              value={form.frequency}
              options={FREQUENCIES}
              disabled={fixedFrequency}
              onSelect={frequency => set({ frequency: frequency as CenterFormValues['frequency'] })}
            />
            {form.frequency === 'MONTHLY' ? (
              <AppDropdown title="Week of month *" sheetTitle="Week of month" value={form.week} options={WEEKS} onSelect={week => set({ week })} />
            ) : null}
          </FieldRow>
          {form.frequency === 'FORTNIGHTLY' ? (
            <AppDatePicker
              title="First meeting *"
              value={form.anchorDate}
              onChange={anchorDate => set({ anchorDate })}
              isError={!!field('meetingAnchorDate')}
              errorMessage={field('meetingAnchorDate')}
            />
          ) : null}
          <FieldRow>
            <AppDropdown title="Meeting day *" sheetTitle="Meeting day" value={form.day} options={DAYS} onSelect={day => set({ day })} />
            <AppDropdown title="Time *" sheetTitle="Time" value={form.time} options={TIMES} onSelect={time => set({ time })} />
          </FieldRow>
          {/* 409 MEETING_TIME_TAKEN (another center of this officer meets then) and CENTER_IN_USE (the day is fixed while loans run): under the day and time. */}
          {field('meetingTime') || field('meetingDay') ? <AppText variant="xs" bold tone="danger">{field('meetingTime') || field('meetingDay')}</AppText> : null}
          <View style={s.target}>
            <AppText variant="sm" bold style={{ color: themeColor.primaryLightText }}>Target groups</AppText>
            <View style={s.stepper}>
              <Stepper value={form.targetGroups} min={1} max={8} onChange={targetGroups => set({ targetGroups })} />
            </View>
          </View>
          <AppText variant="xs" tone="muted">
            {fixedFrequency ? 'A group has started its training: the frequency can no longer change.' : 'Members’ loans must repay at the center’s frequency.'}
          </AppText>
        </SectionCard>
      )}
    </ScreenLayout>
  );
};

export default CenterFormScreen;
