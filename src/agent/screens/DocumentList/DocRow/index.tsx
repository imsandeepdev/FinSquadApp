import React from 'react';
import { Image, ImageURISource, Pressable, View } from 'react-native';
import { AppIcon, AppText, IconName } from '../../../../common/components';
import { TextTone } from '../../../../common/components/AppText';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { getStyles } from './styles';

interface Props {
  icon: IconName;
  name: string;
  /** Red star after the name. */
  required?: boolean;
  meta: string;
  /** Colour of the detail line (a reject reason is red). */
  metaTone?: TextTone;
  /** Thumbnail of the uploaded photo; without it the document-type icon is shown. */
  uri?: string;
  /** Thumbnail from the server (needs the token header), when there is no local uri. */
  source?: ImageURISource;
  /** Status chip under the text. */
  chip?: React.ReactNode;
  /** Button on the right ("Upload"), for a document that is not there yet. */
  action?: React.ReactNode;
  /** Links next to the chip, for an uploaded document. */
  onReplace?: () => void;
  onRemove?: () => void;
  divided?: boolean;
}

/** Document line: thumbnail or type tile, name, detail, status chip with Replace / Remove, optional action. */
const DocRow: React.FC<Props> = ({ icon, name, required, meta, metaTone = 'muted', uri, source, chip, action, onReplace, onRemove, divided }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <View style={[s.row, divided && s.divided]}>
      <View style={s.tile}>
        {uri || source ? (
          <Image source={uri ? { uri } : source!} style={s.thumb} accessibilityLabel={`${name} photo`} />
        ) : (
          <AppIcon name={icon} size={22} color={c.primaryLightText} />
        )}
      </View>
      <View style={s.text}>
        <AppText variant="sm" bold>
          {name}
          {required ? <AppText variant="sm" bold tone="brand">{' *'}</AppText> : null}
        </AppText>
        <AppText variant="xs" tone={metaTone}>{meta}</AppText>
        {chip || onReplace || onRemove ? (
          <View style={s.chip}>
            {chip}
            {onReplace ? (
              <Pressable onPress={onReplace} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Replace ${name}`}>
                <AppText variant="xs" bold style={s.link}>Replace</AppText>
              </Pressable>
            ) : null}
            {onRemove ? (
              <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${name}`}>
                <AppText variant="xs" bold style={s.link}>Remove</AppText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      {action}
    </View>
  );
};

export default DocRow;
