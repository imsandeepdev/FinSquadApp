import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText, ProgressAvatar, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { WorkRow } from '../types';
import { getStyles } from './styles';

interface Props {
  row: WorkRow;
  divider?: boolean;
  onPress: () => void;
}

/** Stage-ring avatar, name · id, group + step, waiting-on chip and age. */
const WorklistRow: React.FC<Props> = ({ row, divider, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <Pressable onPress={onPress} style={[styles.row, divider && styles.divider]}>
      <ProgressAvatar name={row.name} step={row.step} size={44} />
      <View style={styles.body}>
        <AppText variant="sm" bold numberOfLines={1}>
          {row.name} <AppText variant="xs" tone="muted">· {row.ref}</AppText>
        </AppText>
        <AppText variant="xs" tone="muted" numberOfLines={1}>{row.sub}</AppText>
      </View>
      <View style={styles.right}>
        <StatusChip size="sm" {...row.chip} />
        <AppText variant="caption" tone="muted" num>{row.age}</AppText>
      </View>
    </Pressable>
  );
};

export default WorklistRow;
