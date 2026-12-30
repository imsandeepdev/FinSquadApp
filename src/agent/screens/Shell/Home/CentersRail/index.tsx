import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Avatar, PressableScale, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { HomeCenter } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import { formatMoney } from '../../../../../common/utils/format';
import { meetingText } from '../view';
import { getStyles } from './styles';

/** "All centers" has the rest. */
const SHOWN = 3;

interface Props {
  centers: HomeCenter[];
  onOpen: (centerId: number) => void;
  /** "+ Group" on a center that may get one (28). */
  onGroup: (centerId: number) => void;
  onNew: () => void;
  onSeeAll: () => void;
}

/** My centers (74, soonest meeting first), one card each: name, code, groups and members, next meeting (red when today), up to three faces, what is due by that meeting, "+ Group"; then "New center". */
const CentersRail: React.FC<Props> = ({ centers, onOpen, onGroup, onNew, onSeeAll }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.wrap}>
      <SectionHead title="My centers" right="All centers" onRight={onSeeAll} />
      {centers.slice(0, SHOWN).map(c => {
        const today = !!c.nextMeeting?.isToday;
        return (
          <PressableScale key={c.id} style={styles.card} scaleTo={0.98} accessibilityRole="button" onPress={() => onOpen(c.id)}>
            <View style={styles.row}>
              <View style={styles.tile}>
                <AppIcon name="mapPin" size={20} color={themeColor.white} />
              </View>
              <View style={styles.flex}>
                <AppText variant="body" bold numberOfLines={1}>{c.name}</AppText>
                <AppText variant="caption" tone="muted" numberOfLines={1}>{c.code} · {c.members} {c.members === 1 ? 'member' : 'members'} · {c.groups} {c.groups === 1 ? 'group' : 'groups'}</AppText>
              </View>
              {c.status !== 'Active' ? <StatusChip tone="warning" dashed size="sm" label={c.status} /> : null}
            </View>
            <View style={[styles.meet, today ? styles.meetToday : null]}>
              <AppIcon name="calendar" size={14} color={today ? themeColor.brandText : themeColor.primaryLightText} />
              <AppText variant="xs" bold={today} numberOfLines={1} style={[styles.flex, today ? styles.meetTodayText : null]}>{meetingText(c)}</AppText>
            </View>
            <View style={styles.foot}>
              {c.faces.length ? (
                <View style={styles.faces}>
                  {c.faces.map((name, i) => (
                    <View key={`${name}${i}`} style={[styles.face, i ? styles.faceNext : null]}>
                      <Avatar name={name} size={26} />
                    </View>
                  ))}
                </View>
              ) : null}
              <View style={styles.flex}>
                {c.due != null ? (
                  <>
                    <AppText variant="caption" tone="muted" numberOfLines={1}>Due at the meeting</AppText>
                    <AppText variant="sm" bold num numberOfLines={1}>{formatMoney(c.due)}</AppText>
                  </>
                ) : !c.faces.length ? (
                  <AppText variant="caption" tone="muted" numberOfLines={1}>No members yet</AppText>
                ) : null}
              </View>
              {c.canCreateGroup ? (
                <Pressable style={styles.add} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Create a group in ${c.name}`} onPress={() => onGroup(c.id)}>
                  <AppIcon name="plus" size={14} color={themeColor.appColor} />
                  <AppText variant="xs" bold style={styles.addText}>Group</AppText>
                </Pressable>
              ) : null}
            </View>
          </PressableScale>
        );
      })}
      <PressableScale style={styles.newCard} scaleTo={0.98} accessibilityRole="button" onPress={onNew}>
        <View style={styles.plus}>
          <AppIcon name="plus" size={18} color={themeColor.appColor} />
        </View>
        <View style={styles.flex}>
          <AppText variant="sm" bold>New center</AppText>
          <AppText variant="caption" tone="muted">Set up a village meeting place</AppText>
        </View>
        <AppIcon name="chevRight" size={16} color={themeColor.placeHolder} />
      </PressableScale>
    </View>
  );
};

export default CentersRail;
