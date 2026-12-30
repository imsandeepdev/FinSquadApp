import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  letter: string;
  title: string;
  meta: string;
  /** Bracketed by a left line labelled "Group first, then center" (the group is approved before it joins a center). */
  anyOrder?: boolean;
  children: React.ReactNode;
}

/** One labelled phase of the checklist: "B · Prepare group and center  Steps 3–5", then its rows. */
const PhaseCard: React.FC<Props> = ({ letter, title, meta, anyOrder, children }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <Card padded={false}>
      <View style={s.head}>
        <View style={s.letter}>
          <AppText variant="caption" bold>{letter}</AppText>
        </View>
        <AppText variant="sm" bold numberOfLines={1} style={s.title}>{title}</AppText>
        <AppText variant="caption" tone="muted">{meta}</AppText>
      </View>
      {anyOrder ? (
        <View style={s.bracket}>
          <View style={s.rail} />
          <View style={s.rows}>
            <View style={s.tag}>
              <AppIcon name="repeat" size={13} color={c.textMuted} />
              <AppText variant="caption" tone="muted" bold>Group first, then center</AppText>
            </View>
            {children}
          </View>
        </View>
      ) : (
        children
      )}
    </Card>
  );
};

export default PhaseCard;
