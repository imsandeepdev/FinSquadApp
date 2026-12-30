import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, StatusChip } from '../../../../common/components';
import { responsiveSize as rs } from '../../../../common/res';

/** Strip under the stage bar of the two credit-manager screens (use as ScreenLayout `banner`). */
const RoleTag: React.FC = () => (
  <View style={styles.row}>
    <StatusChip label="Credit Manager view" tone="review" icon="shieldCheck" size="md" />
    <AppText variant="xs" tone="muted" style={{ flexShrink: 1 }}>shown only with this role · same app</AppText>
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(8), paddingHorizontal: rs(16), paddingBottom: rs(4) },
});

export default RoleTag;
