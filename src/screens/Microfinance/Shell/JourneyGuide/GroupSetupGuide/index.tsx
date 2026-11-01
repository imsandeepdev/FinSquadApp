import React from 'react';
import { View } from 'react-native';
import { AppText, Card, Eyebrow, ListRow } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { Target } from '../../Home/const';
import { GROUP_SETUP } from '../const';
import { getStyles } from './styles';

/** "Set up a group · 8 steps": the official order of group setup, each step a tap to the sensible screen. */
const GroupSetupGuide: React.FC<{ onGo: (to: Target) => void }> = ({ onGo }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={s.wrap}>
      <Eyebrow>{`Set up a group · ${GROUP_SETUP.length} steps`}</Eyebrow>
      <Card padded={false}>
        {GROUP_SETUP.map((step, i) => (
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
