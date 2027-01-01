import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppButton, AppText, Card, ConfirmDialog, CountBadge, IconName, SearchBar, Toggle } from '../../../common/components';
import { ICONS } from '../../../common/components/AppIcon/icons';
import { formatINR } from '../../../common/utils/format';
import { NAVIGATE_NAME } from '../../../common/utils/const';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { authRequests } from '../../../reduxSaga/Slice/auth/authSlice';
import { branchRequests } from '../../../reduxSaga/Slice/branch/branchSlice';
import { useAppDispatch } from '../../../reduxSaga/Store';
import { Product } from '../../../reduxSaga/TypeRequest/branch';
import { useMenu, useRead, useSave } from '../../api';
import { Contact, Empty, Lines, Link, List, Load, Page, Row, StaffCard, Title, layout } from '../../kit';
import { AGENT_SCREEN, useStaffNav } from '../../nav';
import { STAFF_BY_KEY } from '../../routes';
import { useStaffUser } from '../../session';
import { ActivityList } from '../Home';

const iconOf = (name?: string | null): IconName => (name && name in ICONS ? (name as IconName) : 'folder');

/** Menu (94): every line the server sends, by group, with what waits there. A line this app has no screen for says so. */
export const Menu: React.FC = () => {
  const user = useStaffUser();
  const nav = useStaffNav();
  const toast = useToast();
  const { menu } = useMenu();
  const dispatch = useAppDispatch();
  const [q, setQ] = useState('');
  const words = q.trim().toLowerCase();
  const groups = (menu?.groups ?? []).map(g => ({ ...g, items: g.items.filter(i => !words || `${i.label} ${i.about ?? ''}`.toLowerCase().includes(words)) })).filter(g => g.items.length);
  const count = (menu?.groups ?? []).reduce((n, g) => n + g.items.length, 0);
  return (
    <Page title="Menu" onRefresh={() => dispatch(branchRequests.fetchMenu())}>
      <StaffCard user={user} onPress={() => nav.push('account')} />
      {count > 7 ? <SearchBar value={q} onChangeText={setQ} placeholder="Search the menu" /> : null}
      {groups.map(g => (
        <View key={g.name} style={layout.field}>
          <Title>{g.name}</Title>
          <List>
            {g.items.map(i => {
              // A setup page of the panel (`list: true`) has no screen of its own: the one list screen reads it (169).
              const known = !!i.list || i.key in STAFF_BY_KEY || i.key in AGENT_SCREEN;
              return (
                <Row
                  key={i.key}
                  icon={iconOf(i.icon)}
                  title={i.label}
                  subtitle={known ? i.about ?? undefined : 'Update the app to open this'}
                  right={i.waiting ? <CountBadge value={i.waiting} /> : undefined}
                  chevron={known}
                  onPress={() => (i.list ? nav.push('list', { key: i.key, label: i.label }) : known ? nav.open(i.key) : toast.show('Update the app to open this', { tone: 'info' }))}
                />
              );
            })}
          </List>
        </View>
      ))}
      {!groups.length ? <Empty>{words ? `Nothing in your menu matches “${q.trim()}”.` : 'Your menu is empty. Pull down to load it again.'}</Empty> : null}
      <Title>My account</Title>
      <List><Row icon="settings" title="Profile & settings" subtitle="Managers, dark mode, log out" onPress={() => nav.push('account')} /></List>
    </Page>
  );
};

const HELP = [
  ['Why can I not approve something?', 'Nobody approves their own work. If you filed the loan, asked for the payout, collected the money or approved the loan yourself, another person has to do the next step.'],
  ['A menu is missing', 'Menus follow the permissions of your role on the web panel. When a permission is added there, the menu shows here by itself.'],
  ['The agent has a new phone', 'The agent registers it in the app. It then stands under Approvals and App phones.'],
];
export const Account: React.FC = () => {
  const user = useStaffUser();
  const navigation = useNavigation<any>();
  const dispatch = useAppDispatch();
  const { theme, toggleTheme } = useTheme();
  const [asking, setAsking] = useState(false);
  const toLogin = () => navigation.reset({ index: 0, routes: [{ name: NAVIGATE_NAME.LOGIN, params: { stay: true } }] });
  const signOut = () => {
    setAsking(false);
    // 401 or no internet: this phone forgets the session all the same.
    dispatch(authRequests.logout(undefined, { onSuccess: toLogin, onError: toLogin }));
  };
  const above = [user?.reportsTo, user?.branchManager && user.branchManager.name !== user.reportsTo?.name ? user.branchManager : null].filter(Boolean);
  return (
    <Page title="Profile & settings" sub={user?.empCode}>
      <StaffCard user={user} />
      <Lines of={[['Mobile', user?.mobile], ['Email', user?.email], ['Branch', user?.branch]]} />
      {above.length ? <Title>Reports to</Title> : null}
      {above.map(p => <Contact key={p!.name} person={p!} role={p!.role ?? ''} />)}
      <Title>This phone</Title>
      <Card><Toggle variant="switch" label="Dark mode" description="Easier to read in low light" value={theme.mode === 'dark'} onValueChange={toggleTheme} /></Card>
      <Title>Help</Title>
      <Card style={layout.sheet}>
        {HELP.map(([question, answer]) => (
          <View key={question}>
            <AppText variant="sm" bold>{question}</AppText>
            <AppText variant="xs" tone="muted">{answer}</AppText>
          </View>
        ))}
      </Card>
      <AppButton variant="secondary" icon="logout" title="Log out" onPress={() => setAsking(true)} />
      <ConfirmDialog visible={asking} title="Log out?" message="You log in again with your staff ID and password." confirmLabel="Log out" tone="danger" onCancel={() => setAsking(false)} onConfirm={signOut} />
    </Page>
  );
};

/** The bell (102): what happened in the branch. Opening it marks what is on the screen as read (103); the dot stays until the screen is left. */
export const NewsPage: React.FC = () => {
  const save = useSave();
  const read = useRead('fetchNews');
  const newest = read.data?.items[0]?.id;
  useEffect(() => {
    if (newest) save('readNews', newest, { quiet: () => true });
  }, [newest, save]);
  return (
    <Page title="Notifications" sub="Branch activity" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>{news => (news.items.length ? <ActivityList items={news.items} fresh={a => a.read === false} /> : <Empty good>Nothing new in the branch.</Empty>)}</Load>
    </Page>
  );
};

/** 145. Who did what, and when: the newest first, older ones with "Show older". */
export const Audit: React.FC = () => {
  const [before, setBefore] = useState<number | undefined>();
  const read = useRead('fetchAudit', before ? { before } : undefined);
  return (
    <Page title="Audit log" sub="Who did what, and when" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {audit => (
          <>
            {before ? <Link center onPress={() => setBefore(undefined)}>Back to the newest</Link> : null}
            {audit.items.length ? <ActivityList items={audit.items} /> : <Empty>Nothing is written here yet.</Empty>}
            {audit.nextCursor ? <AppButton variant="secondary" title="Show older" onPress={() => setBefore(audit.nextCursor!)} /> : null}
          </>
        )}
      </Load>
    </Page>
  );
};

/** A code of the server as words: REDUCING = Reducing, FLAT_RATE = Flat rate. A text that is words already stays. */
const words = (code: string) => (/^[A-Z_]+$/.test(code) ? code.charAt(0) + code.slice(1).toLowerCase().replace(/_/g, ' ') : code);
/** The most a customer may take in each loan cycle; a line the app cannot read is left out. */
const cycles = (limits: Product['cycleLimits']): [string, string][] => {
  const l = (Array.isArray(limits) ? limits : []).filter(x => typeof x === 'number');
  // One limit: the same for every loan. The last one counts for all loans after it.
  return l.length < 2 ? l.map(x => ['Every loan', `up to ${formatINR(x)}`]) : l.map((x, i) => [`Loan ${i + 1}${i === l.length - 1 ? ' and later' : ''}`, `up to ${formatINR(x)}`]);
};
/** `interestMethod` of 153 is a code; the words are those of the document (and of the quote of 104). */
const INTEREST: Record<string, string> = { REDUCING: 'Reducing balance', FLAT: 'Flat' };

/** 153. Only the group loans (`loanType` JLG) are shown. */
export const Products: React.FC = () => {
  const read = useRead('fetchProducts');
  return (
    <Page title="Loan products" sub="Rates and limits" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <AppText variant="sm" tone="muted">Set by the head office.</AppText>
      <Load read={read}>
        {products => {
          const list = products.items.filter(p => p.loanType === 'JLG');
          const range = (a: number, b: number, unit: string) => (a === b ? `${a}${unit}` : `${a} to ${b}${unit}`);
          return list.length ? (
            <>
              {list.map(p => (
                <View key={p.id} style={layout.field}>
                  <Title>{p.productName}</Title>
                  <Lines of={[['Amount', `${formatINR(p.minAmount)} to ${formatINR(p.maxAmount)}`], ['Interest a year', range(p.roiFrom, p.roiTo, '%')], ['Tenure', p.tenures?.length ? `${p.tenures.join(', ')} months` : range(p.minTenure, p.maxTenure, ' months')], ['Interest', p.interestMethod ? INTEREST[p.interestMethod] ?? words(p.interestMethod) : null], ['Paid back', p.frequencies?.map(words).join(', ')], ...cycles(p.cycleLimits), ['For', p.loanPurposes?.join(', ')]]} />
                </View>
              ))}
            </>
          ) : <Empty>No group loan product is set up.</Empty>;
        }}
      </Load>
    </Page>
  );
};
