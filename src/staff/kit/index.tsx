// The parts the staff screens are made of, put together from the shared kit in `src/common/components`.
import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import {
  ActionBar, ActionBarAction, AppButton, AppIcon, AppText, AppTextInput, Avatar, BottomSheet, Card, ChipGroup, IconName, InfoNote,
  KeyValueList, ListRow, RingProgress, RollingText, ScreenLayout, SkeletonDetail, SkeletonList, StatusChip, TabHeader, Timeline,
} from '../../common/components';
import { TextTone } from '../../common/components/AppText';
import { ToneName } from '../../common/res/colors/theme.types';
import { responsiveSize as rs } from '../../common/res';
import { formatINR } from '../../common/utils/format';
import { useTheme } from '../../common/utils/provider/themeProvider';
import { useToast } from '../../common/utils/provider/toastProvider';
import { noteText, taskInfo, taskParams } from '../../reduxSaga/Helper/branch/branchHelper';
import { isNetworkError } from '../../reduxSaga/Helper/common/apiHelper';
import { MoneySum, Task } from '../../reduxSaga/TypeRequest/branch';
import { ApiError } from '../../reduxSaga/TypeRequest/common/apiTypes';
import { getStyles as getProfileStyles } from '../../agent/screens/Shell/More/styles';
import { agoWord } from '../data/time';
import { useInTab, useStaffNav } from '../nav';
import { useStaffUser } from '../session';

/** Whole rupees: the lists of the branch never show paise. */
export const whole = (n: number) => formatINR(Math.round(n));

/** Opens the phone's dialer. */
export const useCall = () => {
  const toast = useToast();
  return (mobile: string) => {
    Linking.openURL(`tel:${mobile}`).catch(() => toast.show('This phone cannot make calls', { tone: 'danger' }));
  };
};

// ------------------------------------------------------------------ page ----
type PageProps = {
  title: string;
  sub?: string;
  /** The phone in the header calls this number. */
  call?: string;
  right?: { icon: IconName; onPress: () => void }[];
  /** As a bottom tab the screen has no Back: its header is the tab's. */
  tabRight?: React.ReactNode;
  closeIcon?: boolean;
  footer?: React.ReactNode;
  /** Pull down to read again. */
  onRefresh?: () => void;
  refreshing?: boolean;
  children?: React.ReactNode;
};
/** One staff screen: a header with Back, or the tab's header when the screen stands in the bottom bar. */
export const Page: React.FC<PageProps> = ({ title, sub, call, right, tabRight, closeIcon, footer, onRefresh, refreshing, children }) => {
  const inTab = useInTab();
  const branch = useStaffUser()?.branch ?? '';
  const dial = useCall();
  const actions = [...(right ?? []), ...(call ? [{ icon: 'phone' as const, onPress: () => dial(call) }] : [])];
  return (
    <ScreenLayout
      title={inTab ? undefined : title}
      subtitle={inTab ? undefined : sub}
      hideBack={inTab}
      closeIcon={closeIcon}
      headerRight={inTab || !actions.length ? undefined : actions}
      header={inTab ? <TabHeader eyebrow={branch} title={title} right={tabRight} /> : undefined}
      onRefresh={onRefresh}
      refreshing={refreshing}
      footer={footer}>
      {children}
    </ScreenLayout>
  );
};

/** The sticky footer of a decision: a note, then the buttons on one line. */
export const Foot: React.FC<{ note?: string | null; actions: ActionBarAction[] }> = ({ note, actions }) => (
  <ActionBar hint={note || undefined} actions={actions} layout={actions.length === 2 ? 'row' : 'stack'} />
);

// ----------------------------------------------------------- small parts ----
export const Title: React.FC<{ children: string; right?: string | number | null; link?: { label: string; onPress: () => void } }> = ({ children, right, link }) => (
  <View style={st.title}>
    <AppText variant="h2" style={st.flex}>{children}</AppText>
    {link ? <Link onPress={link.onPress}>{link.label}</Link> : typeof right === 'number' ? <View style={st.count}><AppText variant="caption" bold num tone="muted">{right}</AppText></View> : right != null && right !== '' ? <AppText variant="xs" tone="muted">{right}</AppText> : null}
  </View>
);
export const Link: React.FC<{ children: string; onPress: () => void; center?: boolean }> = ({ children, onPress, center }) => (
  <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" style={center && st.linkCenter}>
    <AppText variant="sm" bold tone="brand">{children}</AppText>
  </Pressable>
);
export const Face: React.FC<{ name: string; size?: number }> = ({ name, size = 40 }) => <Avatar name={name} size={size} />;
/** Rows of "label: value" on a card; an empty value leaves its row out. */
export const Lines: React.FC<{ of: [string, React.ReactNode, TextTone?][] }> = ({ of }) => (
  <Card>
    <KeyValueList divided items={of.filter(([, v]) => v != null && v !== '').map(([label, value, tone]) => ({ label, value, tone }))} />
  </Card>
);
/** A card of rows with hairlines between them. */
export const List: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme: { themeColor: c } } = useTheme();
  const rows = React.Children.toArray(children);
  if (!rows.length) return null;
  return (
    <Card padded={false}>
      {rows.map((row, i) => <View key={i} style={i > 0 && { borderTopWidth: 1, borderTopColor: c.borderSubtle }}>{row}</View>)}
    </Card>
  );
};
export const Row = ListRow;
/** A row with a face, two or three lines of text and something on the right. */
export const PersonRow: React.FC<{ name: string; title?: string; lines?: (string | false | null | undefined)[]; badLine?: string | false | null; right?: React.ReactNode; onPress?: () => void; chevron?: boolean }> = ({ name, title, lines = [], badLine, right, onPress, chevron }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={({ pressed }) => [st.personRow, pressed && { backgroundColor: c.surface2 }]}>
      <Face name={name} />
      <View style={st.flex}>
        <AppText variant="body" bold numberOfLines={1}>{title ?? name}</AppText>
        {lines.filter(Boolean).map(l => <AppText key={l as string} variant="xs" tone="muted" numberOfLines={2}>{l}</AppText>)}
        {badLine ? <AppText variant="xs" tone="danger">{badLine}</AppText> : null}
      </View>
      {right}
      {chevron ?? (!!onPress && !right) ? <AppIcon name="chevRight" size={18} color={c.textSubtle} /> : null}
    </Pressable>
  );
};
/** An amount with a status chip under it, at the end of a row. */
export const End: React.FC<{ amount?: string; tone?: TextTone; chip?: { label: string; tone: ToneName } }> = ({ amount, tone, chip }) => (
  <View style={st.end}>
    {amount ? <AppText variant="sm" bold num tone={tone}>{amount}</AppText> : null}
    {chip ? <StatusChip size="sm" keepCase label={chip.label} tone={chip.tone} /> : null}
  </View>
);
export const Empty: React.FC<{ children: string; good?: boolean }> = ({ children, good }) => {
  const { theme: { themeColor: c } } = useTheme();
  const tone = good ? c.tone.success : c.tone.neutral;
  return (
    <Card>
      <View style={st.empty}>
        <View style={[st.emptyTile, { backgroundColor: tone.bg }]}><AppIcon name={good ? 'check' : 'info'} size={18} color={tone.fg} strokeWidth={2.2} /></View>
        <AppText variant="sm" tone="muted" style={st.flex}>{children}</AppText>
      </View>
    </Card>
  );
};
/** Shown in place of the buttons when the person may only look, or has a hand in it already. */
export const OnlyLook: React.FC<{ children: string }> = ({ children }) => <InfoNote icon="lock">{children}</InfoNote>;
export const Alert: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Card style={{ backgroundColor: c.tone.danger.bg, borderColor: c.tone.danger.border }}>
      <View style={st.rowTop}>
        <AppIcon name="alert" size={20} color={c.tone.danger.fg} />
        <View style={st.flex}>
          <AppText variant="sm" bold>{title}</AppText>
          <AppText variant="xs" tone="muted">{text}</AppText>
        </View>
      </View>
    </Card>
  );
};
export const CheckRow: React.FC<{ ok: boolean; open?: boolean; label: string; why?: string | null }> = ({ ok, open, label, why }) => {
  const { theme: { themeColor: c } } = useTheme();
  const tone = c.tone[ok ? 'success' : open ? 'warning' : 'danger'];
  return (
    <View style={st.rowTop}>
      <View style={[st.dot, { backgroundColor: tone.bg }]}><AppIcon name={ok ? 'check' : open ? 'clock' : 'x'} size={13} color={tone.fg} strokeWidth={2.4} /></View>
      <View style={st.flex}>
        <AppText variant="sm" bold>{label}</AppText>
        {why ? <AppText variant="xs" tone="muted">{why}</AppText> : null}
      </View>
    </View>
  );
};
/** Who did what, oldest first; a step nobody did yet is grey. */
export const Trail: React.FC<{ of: [string, string, boolean?][] }> = ({ of }) => (
  <Card>
    <Timeline items={of.map(([title, subtitle, done = true]) => ({ title, subtitle, status: done ? 'done' : 'pending' }))} />
  </Card>
);
/** Figures side by side: "742 Score | 1 Other lenders". */
export const Tiles: React.FC<{ of: [string, string | number, TextTone?][] }> = ({ of }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Card padded={false} style={st.tiles}>
      {of.map(([label, value, tone], i) => (
        <View key={label} style={[st.tile, i > 0 && { borderLeftWidth: 1, borderLeftColor: c.borderSubtle }]}>
          <AppText variant="h" num tone={tone} numberOfLines={1} adjustsFontSizeToFit>{value}</AppText>
          <AppText variant="caption" tone="muted" style={st.center}>{label}</AppText>
        </View>
      ))}
    </Card>
  );
};
/** A grid of two figures a line, each with its small label on top. */
export const Cells: React.FC<{ of: [string, string | number, string?][]; columns?: number }> = ({ of, columns = 2 }) => (
  <View style={st.cells}>
    {of.map(([label, value, sub]) => (
      <View key={label} style={{ width: `${100 / columns}%` }}>
        <AppText variant="caption" tone="muted">{label}</AppText>
        <AppText variant="h2" num>{value}</AppText>
        {sub ? <AppText variant="caption" tone="subtle">{sub}</AppText> : null}
      </View>
    ))}
  </View>
);
/** The graphite block on top of a file: what it is about in one big figure. */
export const Top: React.FC<{ label: string; sum: string; sub?: string; facts?: [string, string][] }> = ({ label, sum: total, sub, facts }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Card variant="ink">
      <AppText variant="caps" style={{ color: c.inkMuted }}>{label}</AppText>
      <AppText variant="display" num style={{ color: c.white }}>{total}</AppText>
      {sub ? <AppText variant="sm" style={{ color: c.inkMuted }}>{sub}</AppText> : null}
      {facts?.length ? (
        <View style={[st.cells, st.facts, { borderTopColor: 'rgba(255,255,255,0.14)' }]}>
          {facts.map(([k, v]) => (
            <View key={k} style={st.half}>
              <AppText variant="caption" style={{ color: c.inkMuted }}>{k}</AppText>
              <AppText variant="sm" bold style={{ color: c.white }}>{v}</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
};
/** A place where a photo stands once the documents come from the server. */
export const Photo: React.FC<{ icon: IconName; text: string }> = ({ icon, text }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[st.photo, { backgroundColor: c.surface2, borderColor: c.borderStrong }]}>
      <AppIcon name={icon} size={36} color={c.textMuted} strokeWidth={1.5} />
      <AppText variant="xs" tone="muted">{text}</AppText>
    </View>
  );
};
/** A small tile of a document: its picture, its name and where it stands. */
export const DocTile: React.FC<{ icon: IconName; name: string; status: string; tone: ToneName; onPress: () => void }> = ({ icon, name, status, tone, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[st.doc, { backgroundColor: c.cardColor, borderColor: tone === 'neutral' ? c.borderSubtle : c.tone[tone].border }]}>
      <View style={[st.docPic, { backgroundColor: c.surface2 }]}><AppIcon name={icon} size={26} color={c.textMuted} strokeWidth={1.5} /></View>
      <AppText variant="xs" bold numberOfLines={1}>{name}</AppText>
      <AppText variant="caption" tone={tone === 'neutral' ? 'muted' : tone}>{status}</AppText>
    </Pressable>
  );
};
export const Docs: React.FC<{ children: React.ReactNode }> = ({ children }) => <View style={st.docs}>{children}</View>;

// --------------------------------------------------------- today's money ----
type MoneyBar = Pick<MoneySum, 'due' | 'received' | 'missed'>;
/** One bar of today's money: came (green), missed (red), still to come (grey). */
export const Bar: React.FC<{ m: MoneyBar }> = ({ m }) => {
  const { theme: { themeColor: c } } = useTheme();
  const all = Math.max(1, m.due);
  return (
    <View style={[st.bar, { backgroundColor: c.surface3 }]} accessibilityRole="image" accessibilityLabel={`${whole(m.received)} of ${whole(m.due)} received`}>
      <View style={{ width: `${(m.received / all) * 100}%`, backgroundColor: c.tone.success.solid }} />
      <View style={{ width: `${(m.missed / all) * 100}%`, backgroundColor: c.tone.danger.solid }} />
    </View>
  );
};
/** A single bar of one colour, as a share of the longest. */
export const Meter: React.FC<{ share: number; tone?: ToneName }> = ({ share, tone = 'neutral' }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[st.bar, { backgroundColor: c.surface3 }]}>
      <View style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%`, backgroundColor: tone === 'neutral' ? c.ink : c.tone[tone].solid }} />
    </View>
  );
};
export const Three: React.FC<{ m: Pick<MoneySum, 'due' | 'received' | 'missed' | 'left'> }> = ({ m }) => (
  <View style={st.three}>
    <View style={st.flex}><AppText variant="caption" tone="muted">To collect</AppText><AppText variant="h2" num>{whole(m.due)}</AppText></View>
    <View style={st.flex}><AppText variant="caption" tone="muted">Received</AppText><AppText variant="h2" num tone="success">{whole(m.received)}</AppText></View>
    <View style={st.flex}><AppText variant="caption" tone="muted">{m.missed ? 'Missed' : 'Left'}</AppText><AppText variant="h2" num tone={m.missed ? 'danger' : 'default'}>{whole(m.missed || m.left)}</AppText></View>
  </View>
);
export const BarKey: React.FC = () => {
  const { theme: { themeColor: c } } = useTheme();
  const keys: [string, string][] = [['Received', c.tone.success.solid], ['Missed', c.tone.danger.solid], ['Left', c.surface3]];
  return (
    <View style={st.key}>
      {keys.map(([label, color]) => (
        <View key={label} style={st.keyItem}><View style={[st.keyDot, { backgroundColor: color }]} /><AppText variant="caption" tone="muted">{label}</AppText></View>
      ))}
    </View>
  );
};
/** One line of money with its bar: a center, a group or an agent. */
export const MoneyRow: React.FC<{ name: string; right: string; rightTone?: TextTone; bar: React.ReactNode; left: string; leftTone?: TextTone; end?: string; onPress?: () => void }> = ({ name, right, rightTone, bar, left, leftTone, end, onPress }) => (
  <Pressable disabled={!onPress} onPress={onPress} style={st.money}>
    <View style={st.between}><AppText variant="sm" bold style={st.flex} numberOfLines={1}>{name}</AppText><AppText variant="sm" bold num tone={rightTone}>{right}</AppText></View>
    {bar}
    <View style={st.between}><AppText variant="caption" tone={leftTone ?? 'muted'}>{left}</AppText>{end ? <AppText variant="caption" tone="muted">{end}</AppText> : null}</View>
  </Pressable>
);
/** Three steps side by side with an icon: "With agents | To verify | Verified today". */
export const Way: React.FC<{ of: { label: string; value: string | number; sub?: string; icon?: IconName; tone?: ToneName }[] }> = ({ of }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={st.three}>
      {of.map(x => (
        <View key={x.label} style={st.wayItem}>
          {x.icon ? <View style={[st.sq, { backgroundColor: c.tone[x.tone ?? 'neutral'].bg }]}><AppIcon name={x.icon} size={16} color={c.tone[x.tone ?? 'neutral'].fg} /></View> : null}
          <AppText variant="h2" num>{x.value}</AppText>
          <AppText variant="caption" tone="muted" style={st.center}>{x.label}</AppText>
          {x.sub ? <AppText variant="caption" tone="subtle" style={st.center}>{x.sub}</AppText> : null}
        </View>
      ))}
    </View>
  );
};

const MODES: [string, 'cash' | 'upi' | 'autopay', IconName][] = [['Cash', 'cash', 'banknote'], ['UPI', 'upi', 'smartphone'], ['Autopay', 'autopay', 'repeat']];
/** The slip of a day's collection. */
export const Slip: React.FC<{ c: { collected: number; left: number; cash: number; upi: number; autopay: number }; overdue: number; onPress?: () => void }> = ({ c: day, overdue, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const total = day.collected + day.left;
  const share = total ? Math.round((day.collected / total) * 100) : null;
  return (
    <Card variant="ink" onPress={onPress} style={[st.slip, { backgroundColor: c.appColor, borderColor: c.appColor }]}>
      <View style={st.slipOrbBig} />
      <View style={st.slipOrbSmall} />
      <View style={st.between}>
        <View style={st.flex}>
          <View style={st.slipTag}><AppIcon name="wallet" size={13} color={c.white} /><AppText variant="caption" bold style={{ color: c.white }}>{day.left > 0 ? 'Left to collect today' : 'Collected today'}</AppText></View>
          <View style={st.slipAmount}><RollingText text={formatINR(day.left > 0 ? day.left : day.collected)} style={{ color: c.white }} /></View>
          <AppText variant="xs" style={st.slipSoft}>{day.left > 0 ? `${formatINR(day.collected)} of ${formatINR(total)} is in` : total ? 'Everything due today is in' : 'Nothing is due today'}</AppText>
        </View>
        {share != null ? (
          <RingProgress percent={share} size={64} stroke={7} color={c.white} trackColor="rgba(255,255,255,0.22)">
            <AppText variant="sm" bold num style={{ color: c.white }}>{share}%</AppText>
          </RingProgress>
        ) : onPress ? <View style={st.slipGo}><AppIcon name="chevRight" size={18} color={c.white} /></View> : null}
      </View>
      <View style={[st.three, st.gapTop]}>
        {MODES.map(([label, k, icon]) => (
          <View key={k} style={st.slipMode}>
            <View style={st.between}><AppText variant="caption" style={st.slipSoft}>{label}</AppText><AppIcon name={icon} size={14} color="rgba(255,255,255,0.75)" /></View>
            <AppText variant="body" bold num style={{ color: c.white }}>{formatINR(day[k])}</AppText>
          </View>
        ))}
      </View>
      {overdue > 0 ? (
        <View style={[st.between, st.gapTop]}>
          <AppText variant="xs" style={{ color: c.inkMuted }}>Overdue from earlier days</AppText>
          <AppText variant="sm" bold num style={{ color: c.tone.danger.border }}>{formatINR(overdue)}</AppText>
        </View>
      ) : null}
    </Card>
  );
};

// ------------------------------------------------------- pending approvals ----
/** What waits, as one card: who and how much, what it is, how long it waits, and the thing to do. */
export const TaskCard: React.FC<{ t: Task }> = ({ t }) => {
  const nav = useStaffNav();
  const { theme: { themeColor: c } } = useTheme();
  const info = taskInfo(t);
  const tone = c.tone[info.tone];
  const note = noteText(t.note);
  return (
    <Card onPress={info.screen ? () => nav.push(info.screen!, taskParams(t)) : undefined} style={t.late && { borderColor: c.tone.danger.border }}>
      <View style={st.rowTop}>
        <View style={[st.sqBig, { backgroundColor: tone.bg }]}><AppIcon name={info.icon as IconName} size={22} color={tone.fg} /></View>
        <View style={st.flex}>
          <AppText variant="caption" tone="muted">{info.name}</AppText>
          <View style={st.between}>
            <AppText variant="body" bold style={st.flex} numberOfLines={1}>{t.title}</AppText>
            <AppText variant="body" bold num>{t.amount ? whole(t.amount) : t.count ? `${t.count} members` : ''}</AppText>
          </View>
          {t.place ? <AppText variant="xs" tone="muted">{t.place}</AppText> : null}
          {note ? <AppText variant="xs" tone="warning">{note}</AppText> : null}
          <View style={[st.between, st.gapTop]}>
            <AppText variant="caption" tone={t.late ? 'danger' : 'muted'} style={st.flex}>{t.by ? `${t.by}, ` : ''}{agoWord(t.at)}</AppText>
            {info.screen ? <View style={st.verb}><AppText variant="sm" bold tone="brand">{info.verb}</AppText><AppIcon name="chevRight" size={16} color={c.appColor} /></View> : null}
          </View>
        </View>
      </View>
    </Card>
  );
};
/** The kinds that wait as pills with their number; one tap leaves only that kind. */
export const Kinds: React.FC<{ tasks: Task[]; value: string; onChange: (v: string) => void }> = ({ tasks, value, onChange }) => {
  const kinds = [...tasks.reduce((m, t) => m.set(taskInfo(t).label, (m.get(taskInfo(t).label) || 0) + 1), new Map<string, number>())];
  if (kinds.length < 2) return null;
  return <ChipGroup scroll compact value={value} onChange={onChange} options={[{ label: 'All', value: '', count: tasks.length }, ...kinds.map(([l, n]) => ({ label: l, value: l, count: n }))]} />;
};
/**
 * The body of a screen that reads an API: grey lines while the first answer comes, the server's message with "Try again" when it
 * does not, then the screen. Without internet it says so: an approval is never kept for later.
 */
export function Load<T>({ read, detail, bones, children }: { read: { data: T | null; loading: boolean; error: ApiError | null; reload: () => void }; /** A screen about one thing, not a list. */ detail?: boolean; /** Bones in the shape of this screen, in place of the shared ones. */ bones?: React.ReactNode; children: (data: T) => React.ReactNode }) {
  if (read.data) return <>{children(read.data)}</>;
  if (read.error) {
    return (
      <Card>
        <View style={st.empty}>
          <AppText variant="sm" tone="muted" style={st.center}>{isNetworkError(read.error) ? 'This needs internet. Try again when the phone is online.' : read.error.message}</AppText>
          <AppButton size="sm" variant="secondary" icon="refresh" title="Try again" onPress={read.reload} />
        </View>
      </Card>
    );
  }
  return bones ? <>{bones}</> : detail ? <SkeletonDetail /> : <SkeletonList />;
}
/** The small button at the end of a line: "Review", "View", "Call". */
export const Verb: React.FC<{ label: string; icon?: IconName; onPress: () => void }> = ({ label, icon, onPress }) => (
  <AppButton size="sm" variant="secondary" icon={icon} title={label} onPress={onPress} />
);

// ----------------------------------------------------------------- sheets ----
/** A no always needs a reason: the other person reads it. */
export const Reason: React.FC<{ title: string; text?: string; button: string; /** A note that says yes (a condition is met), not a refusal. */ note?: boolean; /** The fewest letters the server takes (5; 10 to waive a condition). */ min?: number; options?: { label: string; of: string[] }; onClose: () => void; onSave: (reason: string, pick: string) => void }> = ({ title, text, button, note, min = 5, options, onClose, onSave }) => {
  const [reason, setReason] = useState('');
  const [pick, setPick] = useState('');
  const ready = reason.trim().length >= min && (!options || !!pick);
  return (
    <BottomSheet visible onClose={onClose} title={title} footer={<AppButton variant={note ? 'primary' : 'dangerSolid'} title={button} disabled={!ready} onPress={() => onSave(reason.trim(), pick)} />}>
      <View style={st.sheet}>
        {text ? <AppText variant="sm" tone="muted">{text}</AppText> : null}
        {options ? (
          <View style={st.field}>
            <AppText variant="sm" bold>{options.label}</AppText>
            <ChipGroup value={pick} onChange={setPick} options={options.of.map(o => ({ label: o, value: o }))} />
          </View>
        ) : null}
        <AppTextInput title={note ? 'Note' : 'Reason'} placeholder={note ? 'What you checked' : 'Why'} required multiline maxLength={min > 5 ? 500 : 200} helperText={note ? 'It stays on the file' : 'They read this in the app'} value={reason} onChangeText={setReason} />
      </View>
    </BottomSheet>
  );
};
export const SheetBody: React.FC<{ children: React.ReactNode }> = ({ children }) => <View style={st.sheet}>{children}</View>;
/** A label over a set of choices. */
export const Choice: React.FC<{ label: string; value: string; options: string[]; onChange: (v: string) => void }> = ({ label, value, options, onChange }) => (
  <View style={st.field}>
    <AppText variant="sm" bold>{label}</AppText>
    <ChipGroup value={value} onChange={onChange} options={options.map(o => ({ label: o, value: o }))} />
  </View>
);

// ---------------------------------------------------------------- people ----
/** One person of the office with the ways to reach them: a call and an e-mail go out from the phone's own apps. */
export const Contact: React.FC<{ person: { name: string; mobile?: string | null; email?: string | null }; role: string }> = ({ person, role }) => {
  const dial = useCall();
  const toast = useToast();
  return (
    <Card>
      <View style={st.rowTop}>
        <Face name={person.name} size={44} />
        <View style={st.flex}>
          <AppText variant="body" bold>{person.name}</AppText>
          <AppText variant="xs" tone="muted">{role}</AppText>
        </View>
      </View>
      <View style={[st.between, st.gapTop]}>
        {person.mobile ? <AppButton size="sm" variant="secondary" icon="phone" title="Call" containerStyle={st.flex} onPress={() => dial(person.mobile!)} /> : null}
        {person.email ? <AppButton size="sm" variant="secondary" icon="mail" title="Email" containerStyle={st.flex} onPress={() => Linking.openURL(`mailto:${person.email}`).catch(() => toast.show('This phone has no mail app', { tone: 'danger' }))} /> : null}
      </View>
      {!person.mobile && !person.email ? <AppText variant="xs" tone="muted">No number or email is saved for them.</AppText> : null}
    </Card>
  );
};
/** The person's own card, drawn like the agent's profile on More: red ring, name, role and branch, "Profile", the staff ID and branch code. */
export const StaffCard: React.FC<{ user: { name: string; role: string; empCode?: string; branch?: string | null; branchCode?: string | null } | null; onPress?: () => void }> = ({ user, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getProfileStyles(c);
  if (!user) return null;
  const tags = [['user', user.empCode], ['mapPin', user.branchCode]].filter((t): t is [IconName, string] => !!t[1]);
  return (
    <Card variant="ink" style={st.clip} onPress={onPress}>
      <View style={s.orbBig} />
      <View style={s.orbSmall} />
      <View style={s.who}>
        <View style={s.ring}><Avatar name={user.name} size={56} chrome /></View>
        <View style={s.whoText}>
          <AppText numberOfLines={1} style={s.name}>{user.name}</AppText>
          <AppText variant="sm" numberOfLines={1} style={s.muted}>{user.role}</AppText>
          <AppText variant="xs" numberOfLines={1} style={s.muted}>{user.branch}</AppText>
        </View>
        {onPress ? (
          <View style={s.profilePill}>
            <AppText variant="sm" bold style={s.profilePillText}>Profile</AppText>
            <AppIcon name="chevRight" size={16} color={c.ink} />
          </View>
        ) : null}
      </View>
      {tags.length ? (
        <View style={s.tags}>
          {tags.map(([icon, label]) => (
            <View key={label} style={s.tag}>
              <AppIcon name={icon} size={14} color={c.inkMuted} />
              <AppText variant="xs" bold style={s.tagText}>{label}</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
};
/** A customer's file: who it is on top, what is to be done next on its flap. */
export const FileCard: React.FC<{ face: React.ReactNode; name: string; sub: string; loan?: string; tone: ToneName; icon: IconName; status: string; task: string; end?: string; onPress: () => void }> = ({ face, name, sub, loan, tone, icon, status, task, end, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const t = c.tone[tone];
  return (
    <Card padded={false} onPress={onPress}>
      <View style={[st.rowTop, st.pad]}>
        {face}
        <View style={st.flex}>
          <AppText variant="body" bold numberOfLines={1}>{name}</AppText>
          <AppText variant="xs" tone="muted" numberOfLines={1}>{sub}</AppText>
        </View>
        {loan ? <AppText variant="sm" bold num>{loan}</AppText> : null}
      </View>
      <View style={[st.flap, { backgroundColor: t.bg }]}>
        <AppIcon name={icon} size={16} color={t.fg} />
        <View style={st.flex}>
          <AppText variant="caption" style={{ color: t.fg }}>{status}</AppText>
          <AppText variant="sm" bold numberOfLines={1}>{task}</AppText>
        </View>
        {end ? <AppText variant="caption" tone="muted">{end}</AppText> : null}
        <AppIcon name="chevRight" size={16} color={c.textSubtle} />
      </View>
    </Card>
  );
};

const st = StyleSheet.create({
  flex: { flex: 1 },
  clip: { overflow: 'hidden' },
  selfCenter: { alignSelf: 'center' },
  center: { textAlign: 'center' },
  title: { flexDirection: 'row', alignItems: 'baseline', gap: rs(8), marginTop: rs(6) },
  linkCenter: { alignSelf: 'center', paddingVertical: rs(10) },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(10) },
  end: { alignItems: 'flex-end', gap: rs(4) },
  empty: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(10) },
  gapTop: { marginTop: rs(10) },
  count: { minWidth: rs(24), height: rs(22), borderRadius: rs(11), paddingHorizontal: rs(7), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(120,128,140,0.14)' },
  emptyTile: { width: rs(36), height: rs(36), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center' },
  slip: { overflow: 'hidden', borderRadius: rs(22), padding: rs(18) },
  slipOrbBig: { position: 'absolute', width: rs(200), height: rs(200), borderRadius: rs(100), right: -rs(70), top: -rs(90), backgroundColor: 'rgba(255,255,255,0.10)' },
  slipOrbSmall: { position: 'absolute', width: rs(120), height: rs(120), borderRadius: rs(60), left: -rs(40), bottom: -rs(60), backgroundColor: 'rgba(0,0,0,0.10)' },
  slipTag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: rs(6), paddingHorizontal: rs(10), paddingVertical: rs(5), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.16)' },
  slipAmount: { marginTop: rs(8) },
  slipSoft: { color: 'rgba(255,255,255,0.78)' },
  slipGo: { width: rs(36), height: rs(36), borderRadius: rs(18), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  slipMode: { flex: 1, gap: rs(4), padding: rs(10), borderRadius: rs(14), backgroundColor: 'rgba(255,255,255,0.13)' },
  dot: { width: rs(22), height: rs(22), borderRadius: rs(11), alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row' },
  tile: { flex: 1, alignItems: 'center', paddingVertical: rs(12), paddingHorizontal: rs(4) },
  cells: { flexDirection: 'row', flexWrap: 'wrap', rowGap: rs(12) },
  half: { width: '50%' },
  facts: { marginTop: rs(12), paddingTop: rs(12), borderTopWidth: 1 },
  photo: { height: rs(170), borderRadius: rs(12), borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: rs(8) },
  docs: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(10) },
  doc: { width: '47.8%', borderWidth: 1, borderRadius: rs(12), padding: rs(10), gap: rs(4) },
  docPic: { height: rs(64), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', height: rs(8), borderRadius: rs(4), overflow: 'hidden' },
  three: { flexDirection: 'row', gap: rs(8) },
  key: { flexDirection: 'row', gap: rs(14), marginTop: rs(4) },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: rs(5) },
  keyDot: { width: rs(8), height: rs(8), borderRadius: rs(4) },
  money: { gap: rs(6), paddingVertical: rs(8) },
  wayItem: { flex: 1, alignItems: 'center', gap: rs(2) },
  sq: { width: rs(30), height: rs(30), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center', marginBottom: rs(4) },
  sqBig: { width: rs(44), height: rs(44), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  mode: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(6) },
  verb: { flexDirection: 'row', alignItems: 'center', gap: rs(2) },
  sheet: { gap: rs(14) },
  field: { gap: rs(8) },
  pad: { padding: rs(14) },
  flap: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingHorizontal: rs(14), paddingVertical: rs(10), borderBottomLeftRadius: rs(12), borderBottomRightRadius: rs(12) },
});
/** Layout bits the screens share. */
export const layout = st;
