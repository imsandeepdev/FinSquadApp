import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppIcon, AppText, Card, IconName } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../common/res';

export interface ChainNode {
  label: string;
  id: string;
  status: string;
  icon?: IconName;
  tone?: 'success' | 'info' | 'warning';
  /** The record this screen is about. */
  current?: boolean;
  /** Not created yet (dashed). */
  todo?: boolean;
}

/** Customer > Application > Group > Loan: where the record sits in the chain of linked records. */
const Chain: React.FC<{ nodes: ChainNode[] }> = ({ nodes }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Card padded={false} style={styles.box}>
      {nodes.map((n, i) => (
        <React.Fragment key={n.label}>
          {i > 0 ? <AppIcon name="chevRight" size={12} color={c.textSubtle} /> : null}
          <Card variant={n.current ? 'selected' : n.todo ? 'dashed' : 'default'} padded={false} style={styles.node}>
            <AppText variant="caps" tone="muted" numberOfLines={1} style={styles.label}>{n.label}</AppText>
            <AppText variant="sm" bold num numberOfLines={1} tone={n.todo ? 'muted' : 'default'}>{n.id}</AppText>
            <View style={styles.status}>
              {n.icon && n.tone ? <AppIcon name={n.icon} size={12} color={c.tone[n.tone].fg} /> : null}
              <AppText variant="caption" tone={n.todo ? 'muted' : n.tone} numberOfLines={2} style={{ flexShrink: 1 }}>{n.status}</AppText>
            </View>
          </Card>
        </React.Fragment>
      ))}
    </Card>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: rs(2), paddingVertical: rs(12), paddingHorizontal: rs(8) },
  node: { flex: 1, padding: rs(7), gap: rs(2), alignSelf: 'stretch' },
  label: { fontSize: rs(10), letterSpacing: 0.6 },
  status: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(3) },
});

export default Chain;
