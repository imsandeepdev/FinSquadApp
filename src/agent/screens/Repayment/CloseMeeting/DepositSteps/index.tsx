import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

interface Step {
  label: string;
  status: 'done' | 'current' | 'pending';
}

/** Horizontal status stepper: Closed -> Deposited -> Branch verifies (the kit Timeline is vertical). */
const DepositSteps: React.FC<{ steps: Step[] }> = ({ steps }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={s.row}>
      {steps.map((st, i) => (
        <View key={st.label} style={s.cell}>
          <View style={s.rail}>
            <View style={i === 0 ? s.gap : [s.line, steps[i - 1].status === 'done' && s.lineDone]} />
            <View style={[s.node, st.status === 'done' && s.done, st.status === 'current' && s.current, st.status === 'pending' && s.pending]}>
              {st.status === 'done' ? (
                <AppIcon name="check" size={16} color={c.white} strokeWidth={3} />
              ) : (
                <AppText variant="sm" bold tone={st.status === 'current' ? 'brand' : 'muted'}>{i + 1}</AppText>
              )}
            </View>
            <View style={i === steps.length - 1 ? s.gap : [s.line, st.status === 'done' && s.lineDone]} />
          </View>
          <AppText variant="xs" bold={st.status === 'current'} align="center" style={s.label}>{st.label}</AppText>
        </View>
      ))}
    </View>
  );
};

export default DepositSteps;
