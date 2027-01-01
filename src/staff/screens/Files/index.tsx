import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppText, Card, ChipGroup, StatusChip } from '../../../common/components';
import { formatINR } from '../../../common/utils/format';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { stepLabel } from '../../../reduxSaga/Helper/branch/branchHelper';
import { hasCode } from '../../../reduxSaga/Helper/common/apiHelper';
import { useMenu, useRead, useSave } from '../../api';
import { many } from '../../data/time';
import { Empty, Link, Load, Page, Row, layout } from '../../kit';
import { useStaffNav } from '../../nav';
import { StepBar } from '../Home';

/** Steps whose files wait for the branch itself: where they are decided. */
const WITH_BRANCH: Record<string, [string, object?]> = { GRT: ['approvals', { kind: 'GRT' }], CREDIT: ['approvals', { kind: 'Loans' }], PAYOUT: ['branchPayouts'] };

/** 131, 132. KYC and loan files: at which step each one stands still, what is missing, and a reminder to the agent (once a day). */
const Files: React.FC<{ route: { params?: { step?: string } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const { may } = useMenu();
  const { theme: { themeColor: c } } = useTheme();
  const [step, setStep] = useState(route.params?.step ?? 'KYC');
  const [asked, setAsked] = useState<number[]>([]);
  const read = useRead('fetchFiles', step);
  const reminds = may('applications:edit') || may('applications:write') || may('kyc:edit');
  const remind = (customerId: number, agent: string) => {
    const reminded = () => { setAsked(x => [...x, customerId]); toast.show(`${agent} is reminded in the app`); };
    // Reminded today already: the same as reminded, not an error.
    save('remindFile', customerId, { done: reminded, quiet: e => (hasCode(e, 'ALREADY_REMINDED' as never) ? (reminded(), true) : false) });
  };
  return (
    <Page title="KYC and loan files" sub={read.data ? `${read.data.total} in progress` : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {files => {
          const s = files.steps.find(x => x.step === step);
          const list = files.items.filter(x => x.step === step);
          const elsewhere = WITH_BRANCH[step];
          return (
            <>
              <ChipGroup scroll compact value={step} onChange={setStep} options={files.steps.map(x => ({ value: x.step, label: stepLabel(x.step), count: x.count }))} />
              {s && s.pending.length > 0 ? (
                <Card>
                  <AppText variant="caps" tone="muted">Pending items</AppText>
                  {s.pending.map(p => <StepBar key={p.text} label={p.text} count={p.count} share={p.count / Math.max(1, s.pending[0].count)} tone="warning" />)}
                </Card>
              ) : null}
              {elsewhere && s?.count ? <Card padded={false}><Row icon="info" tone="info" title={`${many(s.count, 'customer')} here`} subtitle="Pending with the branch." right={<Link onPress={() => nav.open(elsewhere[0], elsewhere[1])}>Open</Link>} /></Card> : null}
              {list.map(x => {
                const old = x.days > files.oldDays;
                const reminded = asked.includes(x.customerId);
                return (
                  <Card key={x.customerId} onPress={() => nav.customer(x.customerId)}>
                    <View style={layout.rowTop}>
                      <View style={[layout.sqBig, layout.selfCenter, { backgroundColor: old ? c.tone.danger.bg : c.surface2 }]}>
                        <AppText variant="h2" num tone={old ? 'danger' : 'default'}>{x.days}</AppText>
                        <AppText variant="caption" tone="muted">{x.days === 1 ? 'day' : 'days'}</AppText>
                      </View>
                      <View style={layout.flex}>
                        <AppText variant="body" bold>{x.name}</AppText>
                        <AppText variant="xs" tone="muted">{x.pending}{x.amount ? ` · ${formatINR(x.amount)}` : ''}</AppText>
                        <AppText variant="xs" tone="muted">{[x.agent?.name, x.group, x.center].filter(Boolean).join(', ')}</AppText>
                        {x.sentBack ? <StatusChip size="sm" keepCase tone="warning" label="Sent back" /> : null}
                      </View>
                      {reminds && s?.owner === 'AGENT' && x.agent ? <AppButton size="sm" variant={reminded ? 'ghost' : 'secondary'} title={reminded ? 'Reminded' : 'Remind'} disabled={reminded} onPress={() => remind(x.customerId, x.agent!.name)} /> : null}
                    </View>
                  </Card>
                );
              })}
              {!list.length && !(elsewhere && s?.count) ? <Empty good>Nobody waits at this step.</Empty> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};
export default Files;
