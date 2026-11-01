import React from 'react';
import { View } from 'react-native';
import { AppText, Field, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { maskMobile } from '../../../../../utils/format';
import { getStyles } from './styles';

/** Mobile that already passed OTP: shown masked, never editable, with the OTP chip inside the box. */
const VerifiedMobile: React.FC<{ mobile: string }> = ({ mobile }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <Field label="Mobile · shared phone allowed" required>
      <View style={s.box}>
        <View style={s.prefix}>
          <AppText variant="body" tone="muted" bold>+91</AppText>
        </View>
        <AppText variant="body" num style={s.value} numberOfLines={1}>{maskMobile(mobile)}</AppText>
        <StatusChip label="OTP ✓" tone="success" icon="shieldCheck" size="sm" />
      </View>
    </Field>
  );
};

export default VerifiedMobile;
