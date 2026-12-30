import React from 'react';
import { View } from 'react-native';
import { AppButton, AppIcon, AppText, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { SyncItem } from '../types';
import { getStyles } from './styles';

interface Props {
  item: SyncItem;
  divider?: boolean;
  onReview?: () => void;
  onKeepServer?: () => void;
}

/** One queued record: icon tile, title, reason / actions and a status chip. */
const SyncRow: React.FC<Props> = ({ item, divider, onReview, onKeepServer }) => {
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const tone = item.status === 'failed' ? 'danger' : item.status === 'conflict' ? 'warning' : 'neutral';
  return (
    <View style={[styles.row, item.status === 'pending' && styles.centered, divider && styles.divider]}>
      <View style={[styles.tile, { backgroundColor: tone === 'neutral' ? c.surface3 : c.tone[tone].bg }]}>
        <AppIcon name={item.icon} size={18} color={tone === 'neutral' ? c.primaryLightText : c.tone[tone].fg} />
      </View>
      <View style={styles.body}>
        <AppText variant="sm" bold>{item.title}</AppText>
        <AppText variant="xs" tone="muted">{item.subtitle}</AppText>
        {item.note ? <AppText variant="xs" tone="danger">{item.note}</AppText> : null}
        {item.status === 'conflict' ? (
          <View style={styles.actions}>
            <AppButton variant="secondary" size="sm" title="Review" onPress={onReview} />
            <AppButton variant="tonal" size="sm" title="Keep server copy" onPress={onKeepServer} />
          </View>
        ) : null}
      </View>
      {item.status === 'failed' ? <StatusChip size="sm" tone="danger" icon="alert" label="Failed" /> : null}
      {item.status === 'conflict' ? <StatusChip size="sm" tone="warning" icon="alert" label="Conflict" /> : null}
      {item.status === 'pending' ? <StatusChip size="sm" dashed icon="clock" label="Pending" /> : null}
    </View>
  );
};

export default SyncRow;
