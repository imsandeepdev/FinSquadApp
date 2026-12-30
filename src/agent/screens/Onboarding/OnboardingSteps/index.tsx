import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ONBOARDING_STEPS as BUILT_IN } from '../const';
import { getStyles } from './styles';

interface Props {
  /** 0-based index of the current step; 6 = every step done. */
  current: number;
  /** The current step failed (credit check not eligible). */
  failed?: boolean;
  /** New customer by Aadhaar, before there is a file: the first step is the Aadhaar, the third only the photo. */
  aadhaarFirst?: boolean;
}

const last = BUILT_IN.length - 1;

/** The 6-step numbered stepper under the header of every stage-1 screen: graphite = done, crimson = now. */
const OnboardingSteps: React.FC<Props> = ({ current, failed, aadhaarFirst }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  // The first five names are the server's (a customer added by Aadhaar has "Aadhaar" and "Photo"); the built-in ones until a file is open.
  const steps = useAppSelector(st => st.onboarding.file?.steps);
  const ONBOARDING_STEPS = BUILT_IN.map((label, i) => (i < last && steps?.[i]?.label) || (aadhaarFirst && i === 0 ? 'Aadhaar' : aadhaarFirst && i === 2 ? 'Photo' : label));
  const shown = Math.min(current, last);
  return (
    <View
      style={s.row}
      accessible
      accessibilityLabel={`Onboarding step ${shown + 1} of ${ONBOARDING_STEPS.length}: ${ONBOARDING_STEPS[shown]}`}>
      {ONBOARDING_STEPS.map((label, i) => {
        const done = i < current;
        const now = i === current;
        const bad = now && failed;
        return (
          <View key={label} style={s.step}>
            <View style={s.track}>
              <View style={[s.line, i === 0 ? s.lineHidden : i <= current && s.lineOn]} />
              <View style={[s.halo, now && (bad ? s.haloFailed : s.haloNow)]}>
                <View style={[s.node, done && s.nodeDone, now && (bad ? s.nodeFailed : s.nodeNow)]}>
                  {done ? (
                    <AppIcon name="check" size={16} color={c.white} strokeWidth={3} />
                  ) : bad ? (
                    <AppIcon name="x" size={16} color={c.tone.danger.fg} strokeWidth={3} />
                  ) : (
                    <AppText variant="sm" bold num tone={now ? 'brand' : 'muted'}>{i + 1}</AppText>
                  )}
                </View>
              </View>
              <View style={[s.line, i === last ? s.lineHidden : i < current && s.lineOn]} />
            </View>
            <AppText
              variant="caption"
              align="center"
              bold={now}
              tone={done || now ? 'default' : 'muted'}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={s.label}>
              {label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
};

export default OnboardingSteps;
