import React from 'react';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { AppButton, AppText, PressableScale, ShineSweep } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { SHADE, getStyles } from './styles';

interface Props {
  time: string;
  meridiem: string;
  title: string;
  subtitle: string;
  /** "Start" today, "Open" for a later day. */
  action: string;
  onPress: () => void;
}

/** The one crimson card on Home: next center meeting with its button. */
const NextMeetingCard: React.FC<Props> = ({ time, meridiem, title, subtitle, action, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <PressableScale onPress={onPress} scaleTo={0.985} style={styles.card}>
      <LinearGradient colors={SHADE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <ShineSweep />
      <View style={styles.time}>
        <AppText num style={styles.timeText}>{time}</AppText>
        <AppText style={styles.meridiem}>{meridiem}</AppText>
      </View>
      <View style={styles.body}>
        <AppText numberOfLines={1} style={styles.title}>{title}</AppText>
        <AppText variant="xs" numberOfLines={2} style={styles.sub}>{subtitle}</AppText>
      </View>
      <AppButton variant="onInk" size="sm" title={action} onPress={onPress} />
    </PressableScale>
  );
};

export default NextMeetingCard;
