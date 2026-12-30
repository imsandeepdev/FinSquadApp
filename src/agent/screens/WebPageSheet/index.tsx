import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { AppIcon, AppText, Callout } from '../../../common/components';
import { responsiveSize as rs } from '../../../common/res';
import { useTheme } from '../../../common/utils/provider/themeProvider';

interface Props {
  /** The page to show; null = closed. */
  url: string | null;
  title: string;
  /** Closed by the officer: the screen then asks the server for the news. */
  onClose: () => void;
}

/**
 * A web page of the server or its partner (eSign, Autopay) inside the app, as a full-screen sheet: the officer stays in the app
 * and comes back to the same screen. The page shares the app's cookies, which the test server's gate needs.
 */
const WebPageSheet: React.FC<Props> = ({ url, title, onClose }) => {
  const { theme: { themeColor: c } } = useTheme();
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => setFailed(null), [url]);
  const host = url ? url.replace(/^https?:\/\//, '').split('/')[0] : '';

  return (
    <Modal visible={!!url} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.fill, { backgroundColor: c.background, paddingTop: insets.top }]}>
        <View style={[styles.bar, { borderBottomColor: c.borderColor }]}>
          <View style={styles.fill}>
            <AppText variant="body" bold numberOfLines={1}>{title}</AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>{host}</AppText>
          </View>
          <Pressable onPress={onClose} style={[styles.close, { backgroundColor: c.surface3 }]} accessibilityRole="button" accessibilityLabel="Close this page" hitSlop={8}>
            <AppIcon name="x" size={20} color={c.primaryText} />
          </Pressable>
        </View>
        {failed ? (
          <View style={styles.failed}>
            <Callout
              tone="danger"
              icon="alert"
              title="Could not open the page"
              description={failed}
              action={{ label: 'Open in the browser', onPress: () => url && Linking.openURL(url).catch(() => undefined) }}
            />
          </View>
        ) : url ? (
          <WebView
            source={{ uri: url }}
            style={styles.fill}
            sharedCookiesEnabled
            startInLoadingState
            renderLoading={() => <View style={[styles.loading, { backgroundColor: c.background }]}><ActivityIndicator color={c.appColor} /></View>}
            onError={e => setFailed(e.nativeEvent.description || 'The page did not load.')}
            onHttpError={e => e.nativeEvent.statusCode >= 400 && setFailed(`The server answered ${e.nativeEvent.statusCode}.`)}
          />
        ) : null}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(16), paddingVertical: rs(10), borderBottomWidth: 1 },
  close: { width: rs(40), height: rs(40), borderRadius: rs(20), alignItems: 'center', justifyContent: 'center' },
  failed: { padding: rs(16) },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});

export default WebPageSheet;
