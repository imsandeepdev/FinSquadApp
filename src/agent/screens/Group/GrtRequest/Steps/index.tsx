import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

export interface Step {
  label: string;
  done: boolean;
}

/** Horizontal stepper: graphite tick = done, crimson ring with its number = the step in progress. */
const Steps: React.FC<{ steps: Step[] }> = ({ steps }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const current = steps.findIndex(st => !st.done);
  return (
    <View style={s.row}>
      {steps.map((st, i) => (
        <View key={st.label} style={s.step}>
          {i < steps.length - 1 ? <View style={s.line} /> : null}
          <View style={[s.halo, i === current && s.haloCurrent]}>
            <View style={[s.node, st.done ? s.nodeDone : i === current && s.nodeCurrent]}>
              {st.done ? (
                <AppIcon name="check" size={16} color={themeColor.white} strokeWidth={3} />
              ) : (
                <AppText variant="sm" bold style={s.number}>{i + 1}</AppText>
              )}
            </View>
          </View>
          <AppText variant="xs" bold align="center">{st.label}</AppText>
        </View>
      ))}
    </View>
  );
};

export default Steps;
