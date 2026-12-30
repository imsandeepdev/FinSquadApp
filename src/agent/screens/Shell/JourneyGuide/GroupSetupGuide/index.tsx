import React from 'react';
import { View } from 'react-native';
import { AppText, Card, Eyebrow, ListRow } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { Target } from '../../Home/const';
import { useAppSelector } from '../../../../../reduxSaga/Store';
import { GROUP_SETUP } from '../const';
import { getStyles } from './styles';

/** "Set up a group": the official order of group setup, each step a tap to the sensible screen. Pledge and training only when the panel has them on. */
const GroupSetupGuide: React.FC<{ onGo: (to: Target) => void }> = ({ onGo }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const group = useAppSelector(st => st.master.lookups?.limits.group);
  const steps = GROUP_SETUP.filter(step => !step.mode || group?.[step.mode] !== 0);
  return (
    <View style={s.wrap}>
      <Eyebrow>{`Set up a group · ${steps.length} steps`}</Eyebrow>
      <Card padded={false}>
        {steps.map((step, i) => (
          <ListRow
            key={step.title}
            divider={i > 0}
            title={step.title}
            subtitle={step.line}
            leading={
              <View style={s.node}>
                <AppText variant="caption" bold num>{i + 1}</AppText>
              </View>
            }
            onPress={() => onGo(step.to)}
          />
        ))}
      </Card>
    </View>
  );
};

export default GroupSetupGuide;
