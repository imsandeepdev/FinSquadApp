import React from 'react';
import { View } from 'react-native';
import { AppText, ListCard } from '../../../../../components';
import { CustomerListItem } from '../../../../../reduxSaga/TypeRequest/customers/customersTypes';
import { toChip } from '../../chip';
import SectionHead from '../SectionHead';
import { styles } from './styles';

interface Props {
  items: CustomerListItem[];
  /** The customer that is being opened. */
  opening: number | null;
  onSelect: (item: CustomerListItem) => void;
  onSeeAll: () => void;
}

/** Recent activity: the customers worked on last, newest first, with where each one stands. */
const ActivityFeed: React.FC<Props> = ({ items, opening, onSelect, onSeeAll }) => (
  <View style={styles.wrap}>
    <SectionHead title="Recent activity" right="See all" onRight={onSeeAll} />
    <ListCard
      items={items.map(i => {
        const chip = toChip(i.chip);
        return {
          title: i.name,
          subtitle: opening === i.id ? 'Opening…' : [i.stage, i.application?.applicationNo ?? i.customerNo].filter(Boolean).join(' · '),
          icon: chip.icon ?? 'user',
          tone: chip.tone,
          right: <AppText variant="caption" tone="muted" num>{i.date}</AppText>,
          onPress: () => onSelect(i),
        };
      })}
    />
  </View>
);

export default ActivityFeed;
