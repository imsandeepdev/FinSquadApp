import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card, Reveal, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { StageDef } from '../../../const';
import { getStyles } from './styles';

interface Props {
  stage: StageDef;
  blurb: string;
  /** Open items waiting at this stage (badge only when > 0). */
  count?: number;
  last?: boolean;
  /** Position in the path: later rows enter a little later. */
  index: number;
  onPress: () => void;
}

/** One step of the vertical path: numbered icon node on the rail, a card with who/what on the right. */
const StageRow: React.FC<Props> = ({ stage, blurb, count, last, index, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <Reveal index={index} style={styles.row}>
      <View style={styles.rail}>
        <View style={styles.node}>
          <AppIcon name={stage.icon} size={20} color={themeColor.primaryLightText} />
          <View style={styles.num}>
            <AppText variant="caption" bold num style={styles.numText}>{stage.step}</AppText>
          </View>
        </View>
        {last ? null : <View style={styles.line} />}
      </View>
      <View style={[styles.body, last && styles.bodyLast]}>
        <Card padded={14} onPress={onPress} style={styles.card}>
          <View style={styles.head}>
            <AppText variant="h2" numberOfLines={1} style={styles.title}>{stage.title}</AppText>
            <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
          </View>
          <View style={styles.chips}>
            <StatusChip size="sm" icon={stage.actor.icon} label={stage.actor.label} keepCase />
            {count ? <StatusChip size="sm" tone="warning" label={`${count} open`} keepCase /> : null}
          </View>
          <AppText variant="sm" tone="muted">{blurb}</AppText>
        </Card>
      </View>
    </Reveal>
  );
};

export default StageRow;
