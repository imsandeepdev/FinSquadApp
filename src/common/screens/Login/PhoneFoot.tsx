import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText } from '../../components';
import { useDevice } from '../../utils/device';
import { useTheme } from '../../utils/provider/themeProvider';
import { getStyles } from './styles';

/** The small print under the buttons of Login and Register: this phone's own session, then the version. */
const PhoneFoot: React.FC<{ version?: boolean }> = ({ version = true }) => {
  const { theme: { themeColor: c } } = useTheme();
  const styles = getStyles(c);
  const device = useDevice();
  return (
    <View style={styles.foot}>
      <View style={styles.session}>
        <View style={styles.sessionTile}><AppIcon name="smartphone" size={16} color={c.primaryLightText} /></View>
        <View style={styles.flex}>
          <AppText variant="caption" bold numberOfLines={1}>This phone gets its own session</AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>{`${device.name} · ${device.os} · App ${device.appVersion} · valid 30 days`}</AppText>
        </View>
        <AppIcon name="shieldCheck" size={16} color={c.tone.success.solid} />
      </View>
      {version ? <AppText variant="caption" tone="muted" align="center">{`v${device.appVersion} (${device.build}) · LoanSetu Finance Ltd · RBI-registered NBFC`}</AppText> : null}
    </View>
  );
};

export default PhoneFoot;
