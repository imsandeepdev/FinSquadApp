import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { StepState } from '../const';
import { getStyles } from './styles';

/** Numbered circle of a stage row: green tick = done, crimson ring = current, dashed lock = needs earlier stages. */
const StepNode: React.FC<{ n: number; state: StepState }> = ({ n, state }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={[s.wrap, state === 'current' && s.halo]}>
      <View style={[s.node, state === 'done' && s.done, state === 'current' && s.current, state === 'locked' && s.locked]}>
        {state === 'done' ? (
          <AppIcon name="check" size={16} color={c.tone.success.fg} strokeWidth={3} />
        ) : state === 'locked' ? (
          <AppIcon name="lock" size={14} color={c.textSubtle} />
        ) : (
          <AppText variant="sm" bold tone={state === 'current' ? 'brand' : 'default'}>{n}</AppText>
        )}
      </View>
    </View>
  );
};

export default StepNode;
