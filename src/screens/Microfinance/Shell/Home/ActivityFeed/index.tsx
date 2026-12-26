import React from 'react';
import { View } from 'react-native';
import { AppText, ListCard } from '../../../../../components';
import { ToneName } from '../../../../../res/colors/theme.types';
import { HomeActivity } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import SectionHead from '../SectionHead';
import { whenText } from '../view';
import { styles } from './styles';

interface Props {
  /** 74 `activity`: the last six milestones. */
  items: HomeActivity[];
  /** The customer that is being opened. */
  opening: number | null;
  onSelect: (item: HomeActivity) => void;
  onSeeAll: () => void;
}

const TONES: string[] = ['success', 'warning', 'danger', 'info', 'neutral', 'review'];

/** Recent activity: what happened last (payments, approvals, GRTs), with who and when. */
const ActivityFeed: React.FC<Props> = ({ items, opening, onSelect, onSeeAll }) => (
  <View style={styles.wrap}>
    <SectionHead title="Recent activity" right="See all" onRight={onSeeAll} />
    <ListCard
      items={items.map(a => ({
        title: [a.title, a.name].filter(Boolean).join(' · '),
        subtitle: a.customerId && opening === a.customerId ? 'Opening…' : a.detail ?? undefined,
        icon: a.tone === 'success' ? 'checkCircle' : a.tone === 'danger' || a.tone === 'warning' ? 'alert' : 'clock',
        tone: (TONES.includes(a.tone) ? a.tone : 'neutral') as ToneName,
        right: <AppText variant="caption" tone="muted" num>{whenText(a.at)}</AppText>,
        onPress: () => onSelect(a),
      }))}
    />
  </View>
);

export default ActivityFeed;
