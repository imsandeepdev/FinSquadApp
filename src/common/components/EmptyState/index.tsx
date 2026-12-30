import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { AppButton } from '../AppButton';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  icon: IconName;
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void; icon?: IconName };
}

const EmptyState: React.FC<Props> = ({ icon, title, description, action }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={styles.box}>
      <View style={[styles.tile, { backgroundColor: c.surface2, borderColor: c.borderColor }]}>
        <AppIcon name={icon} size={44} color={c.textMuted} strokeWidth={1.5} />
      </View>
      <AppText variant="h" align="center">{title}</AppText>
      {description ? <AppText variant="sm" tone="muted" align="center">{description}</AppText> : null}
      {action ? <AppButton variant="secondary" title={action.label} icon={action.icon} onPress={action.onPress} containerStyle={{ marginTop: rs(8) }} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: rs(8), paddingHorizontal: rs(32), paddingVertical: rs(48) },
  tile: { width: rs(96), height: rs(96), borderRadius: rs(24), borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: rs(8) },
});

export default EmptyState;
