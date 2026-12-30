import React from 'react';
import { Pressable, View } from 'react-native';
import { Avatar, AppIcon, AppText } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { getStyles } from './styles';

interface Props {
  name: string;
  role: string;
  /** Home uses this as the hidden "toggle offline" demo switch. */
  onGreetingLongPress?: () => void;
  /** Banner / stat tiles under the greeting. */
  children?: React.ReactNode;
}

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,';
};

/** Graphite greeting header shared by Home and the "no product" state. */
const HeroHeader: React.FC<Props> = ({ name, role, onGreetingLongPress, children }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const toast = useToast();
  return (
    <View style={styles.hero}>
      <View style={styles.row}>
        <Pressable style={styles.greeting} onLongPress={onGreetingLongPress} disabled={!onGreetingLongPress}>
          <Avatar name={name} chrome />
          <View style={styles.texts}>
            <AppText variant="xs" style={styles.hello}>{greeting()}</AppText>
            <AppText variant="h" numberOfLines={1} style={styles.name}>{name} · {role}</AppText>
          </View>
        </Pressable>
        <Pressable
          style={styles.bell}
          accessibilityLabel="Notifications"
          onPress={() => toast.show('Notifications open in a later release', { tone: 'info' })}>
          <AppIcon name="bell" size={22} color={themeColor.white} />
        </Pressable>
      </View>
      {children}
    </View>
  );
};

export default HeroHeader;
