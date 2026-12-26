import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card, CountBadge, ListCard } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { AttentionItem } from '../const';
import { styles } from './styles';

interface Props {
  items: AttentionItem[];
  onSelect: (item: AttentionItem) => void;
}

/** "Needs your attention": up to five prioritised rows, each opens the screen that fixes it. */
const AttentionCard: React.FC<Props> = ({ items, onSelect }) => {
  const { theme: { themeColor } } = useTheme();
  const open = items.filter(i => i.count > 0);
  return (
    <View style={styles.wrap}>
      <SectionHead title="Needs your attention" right={open.length ? `${open.length} to do` : undefined} />
      {open.length ? (
        <ListCard
          items={open.map(i => ({
            title: i.title,
            subtitle: i.sub,
            icon: i.icon,
            tone: i.tone,
            right: (
              <View style={styles.right}>
                <CountBadge value={i.count} />
                <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
              </View>
            ),
            onPress: () => onSelect(i),
          }))}
        />
      ) : (
        <Card padded={14}>
          <View style={styles.clear}>
            <AppIcon name="checkCircle" size={24} color={themeColor.tone.success.solid} />
            <View style={styles.flex}>
              <AppText variant="sm" bold>All caught up</AppText>
              <AppText variant="xs" tone="muted">Nothing is waiting on you right now.</AppText>
            </View>
          </View>
        </Card>
      )}
    </View>
  );
};

export default AttentionCard;
