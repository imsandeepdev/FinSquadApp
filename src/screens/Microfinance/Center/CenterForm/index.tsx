import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppDropdown, AppIcon, AppText, AppTextInput, FieldRow, InfoNote, ListRow, ScreenLayout, SectionCard,
  StatusChip, Stepper,
} from '../../../../components';
import { useDiscardGuard } from '../../../../utils/hooks/useDiscardGuard';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../utils/const';
import { maskMobile } from '../../../../utils/format';
import { stageProps, STEP } from '../../const';
import { leaveForm, missingHint, useDirty } from '../../Onboarding/hooks';
import { PEOPLE } from '../../mock';
import MapPreview from '../MapPreview';
import { CENTER_GROUPS, RAMPUR } from '../const';
import { AREA_TYPES, CENTER_CODE, DAYS, FREQUENCIES, INITIAL_FORM, LEADERS, OFFICERS, TIMES, WEEKS, CenterFormValues } from './const';
import { getStyles } from './styles';

type Step = 'place' | 'meeting';

/** Groups already meeting in this center (the others wait for the Branch Manager's approval). */
const ACTIVE_GROUPS = CENTER_GROUPS.filter(g => g.active);

const readOnly = (title: string, value: string) => <AppTextInput title={title} showTitle titleMessage={value} />;

/**
 * S80 center form as two steps of the same screen: `place` (mockup 145, GPS and address) then `meeting`
 * (146, schedule, leader, target groups and the groups already in the center).
 */
const CenterFormScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [step, setStep] = useState<Step>('place');
  const [form, setForm] = useState<CenterFormValues>(INITIAL_FORM);
  const [capturing, setCapturing] = useState(false);
  const captureTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { allowLeave } = useDiscardGuard(useDirty(form));

  useEffect(
    () => () => {
      if (captureTimer.current) clearTimeout(captureTimer.current);
    },
    [],
  );

  const set = (patch: Partial<CenterFormValues>) => setForm(f => ({ ...f, ...patch }));
  const blank = missingHint([['Center name', form.name], ['Village', form.village], ['Meeting place', form.place]]);
  const leader = PEOPLE[form.leader as keyof typeof PEOPLE];

  const recapture = () => {
    setCapturing(true);
    captureTimer.current = setTimeout(() => {
      setCapturing(false);
      toast.show('GPS captured · ±8 m');
    }, 900);
  };

  const saveCenter = () => {
    allowLeave();
    toast.show('Center saved');
    leaveForm(navigation, MFI_ROUTES.CENTER_DETAIL, { code: CENTER_CODE });
  };

  const actions: ActionBarAction[] =
    step === 'place'
      ? [{ label: 'Next: meeting', disabled: !!blank, onPress: () => setStep('meeting') }]
      : [
          { label: 'Back', onPress: () => setStep('place') },
          { label: 'Save center & continue', onPress: saveCenter },
        ];

  return (
    <ScreenLayout
      key={step} // remount so each step starts at the top
      title="Center formation"
      subtitle={`Step ${STEP.center} of 10 · ${step === 'place' ? 'Village center' : form.name}`}
      stage={stageProps(STEP.center)}
      closeIcon
      footer={
        <ActionBar
          actions={actions}
          hint={step === 'place' ? blank : undefined}
          next={step === 'meeting' ? `Center detail · ${form.name}` : undefined}
        />
      }>
      {step === 'place' ? (
        <>
          <MapPreview
            left={
              <View style={s.gps}>
                <AppIcon name="checkCircle" size={18} color={themeColor.tone.success.solid} />
                <AppText variant="sm" bold>{capturing ? 'Capturing GPS…' : 'GPS captured · ±8 m'}</AppText>
              </View>
            }
            right={<AppButton variant="secondary" size="sm" icon="locate" title="Re-capture" onPress={recapture} loading={capturing} />}
          />
          <SectionCard title="Center" icon="mapPin" bodyStyle={s.body}>
            <FieldRow>
              <AppTextInput title="Center name" required value={form.name} onChangeText={name => set({ name })} />
              <AppTextInput title="Center code" locked value={CENTER_CODE} />
            </FieldRow>
            <FieldRow>
              <AppTextInput title="Village" required value={form.village} onChangeText={village => set({ village })} />
              <AppTextInput title="Gram panchayat" optional value={form.panchayat} onChangeText={panchayat => set({ panchayat })} />
            </FieldRow>
            <FieldRow>
              <AppTextInput title="Block" optional value={form.block} onChangeText={block => set({ block })} />
              <AppDropdown title="Area type *" sheetTitle="Area type" value={form.areaType} options={AREA_TYPES} onSelect={areaType => set({ areaType })} />
            </FieldRow>
            <AppTextInput title="Meeting place" required value={form.place} onChangeText={place => set({ place })} />
            <AppTextInput title="Landmark" optional value={form.landmark} onChangeText={landmark => set({ landmark })} />
          </SectionCard>
        </>
      ) : (
        <>
          <SectionCard title="Meeting" icon="calendar" bodyStyle={s.body}>
            <FieldRow>
              <AppDropdown title="Frequency *" sheetTitle="Frequency" value={form.frequency} options={FREQUENCIES} onSelect={frequency => set({ frequency })} />
              {form.frequency === 'Monthly' ? (
                <AppDropdown title="Week of month *" sheetTitle="Week of month" value={form.week} options={WEEKS} onSelect={week => set({ week })} />
              ) : null}
            </FieldRow>
            <FieldRow>
              <AppDropdown title="Meeting day *" sheetTitle="Meeting day" value={form.day} options={DAYS} onSelect={day => set({ day })} />
              <AppDropdown title="Time *" sheetTitle="Time" value={form.time} options={TIMES} onSelect={time => set({ time })} />
            </FieldRow>
            <FieldRow>
              <AppDropdown title="Center leader *" sheetTitle="Center leader" value={form.leader} options={LEADERS} onSelect={l => set({ leader: l })} />
              {readOnly('Leader mobile', maskMobile(leader.mobile))}
            </FieldRow>
            <FieldRow>
              {readOnly('Distance from branch', `${RAMPUR.distanceKm} km`)}
              <AppDropdown title="Assigned officer *" sheetTitle="Assigned officer" value={form.officer} options={OFFICERS} onSelect={officer => set({ officer })} />
            </FieldRow>
            <View style={s.target}>
              <AppText variant="sm" bold style={{ color: themeColor.primaryLightText }}>Target groups</AppText>
              <View style={s.stepper}>
                <Stepper value={form.targetGroups} min={1} max={8} onChange={targetGroups => set({ targetGroups })} />
              </View>
            </View>
          </SectionCard>

          <SectionCard
            title={`Groups · ${ACTIVE_GROUPS.length} of ${form.targetGroups}`}
            titleStyle="bold"
            icon="users"
            flush
            footer={<InfoNote>Groups join this center after the Branch Manager approves them.</InfoNote>}>
            {ACTIVE_GROUPS.map(({ route, params, ...g }) => (
              <ListRow
                key={g.name}
                divider
                title={g.name}
                subtitle={g.subtitle}
                right={<StatusChip label={g.chip.label} tone={g.chip.tone} icon={g.chip.icon} size="sm" />}
                onPress={route ? () => navigation.navigate(MFI_ROUTES[route], params) : undefined}
              />
            ))}
          </SectionCard>
        </>
      )}
    </ScreenLayout>
  );
};

export default CenterFormScreen;
