import React, { useEffect, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleProp, TextInput, View, ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StoryScreen } from '../StoryScreen';
import ScreenHeader, { HeaderAction } from '../ScreenHeader';
import StageStrip, { StageStripProps } from '../StageStrip';
import Reveal from '../Reveal';
import { useTheme } from '../../utils/provider/themeProvider';
import { useKeyboard } from '../../utils/provider/keyboardProvider';
import { FormFocusProvider } from '../../utils/provider/formFocusProvider';
import { isTablet, responsiveSize as rs } from '../../res';

/**
 * Children as a flat list of {key, node}: fragments are unwrapped so every card gets its own
 * entrance slot. Keys are namespaced by the fragment path so nested ".0" keys never collide,
 * and stay stable when a sibling appears/disappears (no remount, no lost input state).
 */
const flatten = (nodes: React.ReactNode, prefix = ''): { key: string; node: React.ReactNode }[] =>
  React.Children.toArray(nodes).flatMap(n => {
    const key = `${prefix}${React.isValidElement(n) && n.key != null ? n.key : ''}`;
    return React.isValidElement(n) && n.type === React.Fragment
      ? flatten((n.props as { children?: React.ReactNode }).children, `${key}/`)
      : [{ key, node: n }];
  });

export interface ScreenLayoutProps {
  title?: string;
  subtitle?: string;
  /** Defaults to navigation.goBack(). */
  onBack?: () => void;
  hideBack?: boolean;
  closeIcon?: boolean;
  headerRight?: HeaderAction[];
  /** Replace the default header (Home uses its own graphite hero). */
  header?: React.ReactNode;
  /** Graphite block right under a graphite `header`: it scrolls away with the body while the header stays. */
  hero?: React.ReactNode;
  /** Stage progress strip under the header ("Step 4 of 10"). */
  stage?: StageStripProps;
  /** Strip between header and body (offline / sandbox banner). */
  banner?: React.ReactNode;
  /** Pinned bottom area: <ActionBar /> or tab bar spacer. */
  footer?: React.ReactNode;
  /** false = body is a plain View (lists with their own FlatList). */
  scroll?: boolean;
  loading?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Dark status bar content over a graphite header. */
  inkStatusBar?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * Every stage screen = <ScreenLayout title stage footer={<ActionBar/>}> cards... </ScreenLayout>.
 * Handles status bar, safe area, header, stage strip, scroll body (16px gutter, 12px gap),
 * pinned footer and the centred max-width column on tablets.
 */
const ScreenLayout: React.FC<ScreenLayoutProps> = ({
  title = '',
  subtitle,
  onBack,
  hideBack,
  closeIcon,
  headerRight,
  header,
  hero,
  stage,
  banner,
  footer,
  scroll = true,
  loading,
  onRefresh,
  refreshing,
  inkStatusBar,
  contentStyle,
  children,
}) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const offsetY = useRef(0);
  const { visible: keyboardUp, height: keyboardHeight, focusTick } = useKeyboard();

  // Keep the field being typed in above the keyboard: runs when the keyboard opens or resizes
  // and whenever another input takes focus (next field on the keyboard, a tap).
  useEffect(() => {
    if (!keyboardUp || !scroll) {
      return;
    }
    const t = setTimeout(() => {
      const input = (TextInput as any).State?.currentlyFocusedInput?.();
      const sv = scrollRef.current as any;
      if (!input?.measureInWindow || !sv?.measureInWindow) {
        return;
      }
      sv.measureInWindow((_x: number, top: number, _w: number, viewH: number) => {
        input.measureInWindow((_ix: number, inputTop: number, _iw: number, inputH: number) => {
          const margin = rs(24);
          const below = inputTop + inputH + margin - (top + viewH);
          const above = top + margin - inputTop;
          if (below > 0) {
            scrollRef.current?.scrollTo({ y: offsetY.current + below, animated: true });
          } else if (above > 0) {
            scrollRef.current?.scrollTo({ y: Math.max(0, offsetY.current - above), animated: true });
          }
        });
      });
    }, 120); // after the keyboard and the resized view have settled
    return () => clearTimeout(t);
  }, [keyboardUp, keyboardHeight, focusTick, scroll]);

  const column: ViewStyle = isTablet ? { width: '100%', maxWidth: rs(560), alignSelf: 'center' } : { width: '100%' };
  const statusBg = inkStatusBar ? c.ink : c.background;
  return (
    <StoryScreen
      loading={loading}
      statusBarStyle={inkStatusBar ? 'light-content' : c.barStyle}
      statusBarBackgroundColor={statusBg}
      statusBarIosStyle={{ backgroundColor: statusBg }}>
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <View style={[{ flex: 1 }, column]}>
          {/* Behind the scroll body: pulling down to refresh shows graphite above the hero, not a light gap. */}
          {hero ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%', backgroundColor: c.ink }} /> : null}
          {header ?? (
            <View style={scrolled ? { borderBottomWidth: 1, borderBottomColor: c.borderColor } : { borderBottomWidth: 1, borderBottomColor: 'transparent' }}>
              <ScreenHeader
                title={title}
                subtitle={subtitle}
                hideBack={hideBack}
                closeIcon={closeIcon}
                right={headerRight}
                onBack={onBack ?? (() => navigation.canGoBack() && navigation.goBack())}
              />
              {stage ? <StageStrip {...stage} /> : null}
            </View>
          )}
          {banner}
          {scroll ? (
            <ScrollView
              ref={scrollRef}
              style={{ flex: 1 }}
              contentContainerStyle={[{ padding: rs(16), gap: rs(12), paddingBottom: rs(24) }, !!hero && { flexGrow: 1, backgroundColor: c.background }, contentStyle]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              scrollEventThrottle={32}
              onScroll={e => {
                offsetY.current = e.nativeEvent.contentOffset.y;
                setScrolled(offsetY.current > 2);
              }}
              showsVerticalScrollIndicator={false}
              refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.appColor} colors={[c.appColor]} /> : undefined}>
              {hero ? <View style={{ marginTop: -rs(16), marginHorizontal: -rs(16), marginBottom: rs(4) }}>{hero}</View> : null}
              <FormFocusProvider>
              {flatten(children).map(({ key, node }, i) => (
                // gap: a child that draws several cards keeps the same 12px between them.
                <Reveal key={key} index={i} style={{ gap: rs(12) }}>
                  {node}
                </Reveal>
              ))}
              </FormFocusProvider>
            </ScrollView>
          ) : (
            <View style={[{ flex: 1 }, contentStyle]}><FormFocusProvider>{children}</FormFocusProvider></View>
          )}
          {footer}
        </View>
      </View>
    </StoryScreen>
  );
};

export default ScreenLayout;
