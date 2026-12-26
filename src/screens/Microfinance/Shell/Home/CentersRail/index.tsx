import React from 'react';
import { ScrollView, View } from 'react-native';
import { AppIcon, AppText, PressableScale, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { HomeCenter } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import { formatMoney } from '../../../../../utils/format';
import { meetingText } from '../view';
import { getStyles } from './styles';

/** "See all" has the rest. */
const SHOWN = 10;

interface Props {
  centers: HomeCenter[];
  onOpen: (centerId: number) => void;
  onNew: () => void;
  onSeeAll: () => void;
}

/** My centers (74, soonest meeting first): next meeting, members, groups, what is due by that meeting and up to three faces; then "New center". */
const CentersRail: React.FC<Props> = ({ centers, onOpen, onNew, onSeeAll }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.wrap}>
      <SectionHead title="My centers" right="See all" onRight={onSeeAll} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.content}>
        {centers.slice(0, SHOWN).map(c => (
          <PressableScale key={c.id} style={styles.card} scaleTo={0.98} accessibilityRole="button" onPress={() => onOpen(c.id)}>
            <View style={styles.top}>
              <View style={styles.flex}>
                <AppText variant="body" bold numberOfLines={1}>{c.name}</AppText>
                <AppText variant="caption" tone="muted" numberOfLines={1}>{c.code}</AppText>
              </View>
              {c.status !== 'Active' ? <StatusChip tone="warning" dashed size="sm" label={c.status} /> : null}
            </View>
            <View style={styles.next}>
              <AppIcon name="calendar" size={14} color={themeColor.appColor} />
              <AppText variant="xs" numberOfLines={1} style={styles.flex}>{meetingText(c)}</AppText>
            </View>
            <View style={styles.foot}>
              <View style={styles.flex}>
                <AppText variant="caption" tone="muted" numberOfLines={1}>{c.faces.length ? c.faces.join(', ') : c.members ? `${c.members} members` : 'No members yet'}</AppText>
                <AppText variant="sm" bold num numberOfLines={1}>{c.groups ? `${c.groups} ${c.groups === 1 ? 'group' : 'groups'}` : 'No groups yet'}{c.due ? ` · ${formatMoney(c.due)} due` : ''}</AppText>
              </View>
            </View>
          </PressableScale>
        ))}
        <PressableScale style={[styles.card, styles.newCard]} scaleTo={0.98} accessibilityRole="button" onPress={onNew}>
          <View style={styles.plus}>
            <AppIcon name="plus" size={20} color={themeColor.appColor} />
          </View>
          <AppText variant="sm" bold align="center">New center</AppText>
          <AppText variant="caption" tone="muted" align="center">Set up a village meeting place</AppText>
        </PressableScale>
      </ScrollView>
    </View>
  );
};

export default CentersRail;
