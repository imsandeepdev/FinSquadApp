import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Card from '../Card';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  title: string;
  icon?: IconName;
  /** Right side of the header: short muted text or any node (chip, link). */
  meta?: React.ReactNode;
  /** 'caps' = condensed-style label (form sections); 'bold' = normal heading. */
  titleStyle?: 'caps' | 'bold';
  footer?: React.ReactNode;
  /** Render children without the default 14px padding / gap (tables, rows). */
  flush?: boolean;
  bodyStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** Card with a header row (icon + title + meta), a body and an optional footer. */
const SectionCard: React.FC<Props> = ({
  title,
  icon,
  meta,
  titleStyle = 'caps',
  footer,
  flush,
  bodyStyle,
  children,
}) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <Card padded={false}>
      <View style={[s.head, !children && s.headNoBorder]}>
        <View style={s.title}>
          {icon ? <AppIcon name={icon} size={18} color={themeColor.textMuted} /> : null}
          {titleStyle === 'caps' ? (
            <AppText variant="caps" style={{ fontSize: 13, letterSpacing: 1.2 }}>{title}</AppText>
          ) : (
            <AppText variant="h2">{title}</AppText>
          )}
        </View>
        {typeof meta === 'string' ? (
          <AppText variant="xs" tone="muted">{meta}</AppText>
        ) : (
          meta
        )}
      </View>
      {children ? <View style={[!flush && s.body, bodyStyle]}>{children}</View> : null}
      {footer ? <View style={s.foot}>{footer}</View> : null}
    </Card>
  );
};

export default SectionCard;
