import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppButton, AppIcon, AppText, AppTextInput, BottomSheet, Card, InfoNote, Toggle } from '../../../common/components';
import { responsiveSize as rs } from '../../../common/res';
import { formatINR, formatMoney } from '../../../common/utils/format';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { ENDPOINTS } from '../../../reduxSaga/Config';
import { useOpenFile } from '../../../common/utils/hooks/useOpenFile';
import { BranchLoan } from '../../../reduxSaga/TypeRequest/branch';
import { useRead, useSave, useSaving } from '../../api';
import { agoWord } from '../../data/time';
import { Alert, CheckRow, Choice, DocTile, Docs, Foot, Lines, Link, Load, OnlyLook, Page, Reason, SheetBody, Tiles, Title, Top, Trail, layout, whole } from '../../kit';
import { useStaffNav } from '../../nav';

// One loan at credit (104 to 108): what is asked, the income, the checks, the documents. Every button is the server's:
// canApprove, canSendBack, canReviewDocuments. A no asks for a reason.

/** What the customer is told (107 `customerReasonCode`). */
const REJECT: [string, string][] = [['CREDIT_POLICY', 'Credit policy'], ['INCOME_ELIGIBILITY', 'Income / eligibility'], ['KYC_INCOMPLETE', 'KYC incomplete'], ['DOCUMENTS_INVALID', 'Documents invalid'], ['OTHER', 'Other']];
const DOC_STATE = {
  accepted: { label: 'Accepted', tone: 'success' }, uploaded: { label: 'To verify', tone: 'warning' }, rejected: { label: 'Rejected', tone: 'danger' },
  missing: { label: 'Missing', tone: 'neutral' }, expired: { label: 'Expired', tone: 'danger' },
} as const;
type LoanDoc = BranchLoan['documents'][number];
const docIcon = (name: string) => (/photo/i.test(name) ? 'image' as const : 'idcard' as const);

/** 105. Other terms are priced by the server (104 with ?amount=&tenureMonths=) before the button opens. */
const Approve: React.FC<{ loan: BranchLoan; onClose: () => void; onDone: () => void }> = ({ loan, onClose, onDone }) => {
  const { theme: { themeColor: c } } = useTheme();
  const save = useSave();
  const id = loan.application.id;
  const { limits, asked } = loan;
  const [amount, setAmount] = useState(Math.min(asked.amount, limits.maxAmount));
  const [months, setMonths] = useState(asked.tenureMonths);
  const [condition, setCondition] = useState('');
  const priced = useRead('fetchLoan', { id, amount, tenureMonths: months }, l => l.application.id === id && l.quote?.amount === amount && l.quote?.tenureMonths === months);
  const q = priced.data?.quote;
  const errors = Object.values(priced.data?.termErrors ?? {});
  const saving = useSaving('approveLoan');
  const step = (by: number, off: boolean, label: string, icon: 'minus' | 'plus') => (
    <Pressable disabled={off} onPress={() => setAmount(amount + by)} accessibilityRole="button" accessibilityLabel={label} style={[st.round, { borderColor: c.borderStrong }, off && st.off]}>
      <AppIcon name={icon} size={20} />
    </Pressable>
  );
  const approve = () => save('approveLoan', { id, amount, tenureMonths: months, conditions: condition.trim() ? [{ text: condition.trim(), stage: 'Pre-Disbursal' }] : [] }, { done: onDone, refused: onClose });
  return (
    <BottomSheet visible onClose={onClose} title={`Approve ${loan.customer.name}`} footer={<AppButton variant="primary" icon="stamp" title={`Approve ${formatINR(amount)}`} disabled={!q || errors.length > 0} loading={saving} onPress={approve} />}>
      <SheetBody>
        <View style={layout.between}>
          {step(-limits.amountStep, amount - limits.amountStep < limits.minAmount, `${formatINR(limits.amountStep)} less`, 'minus')}
          <View style={st.center}><AppText variant="title" num>{formatINR(amount)}</AppText><AppText variant="caption" tone="muted">asked {formatINR(asked.amount)}</AppText></View>
          {step(limits.amountStep, amount + limits.amountStep > limits.maxAmount, `${formatINR(limits.amountStep)} more`, 'plus')}
        </View>
        {limits.note ? <AppText variant="xs" tone="muted">{limits.note}</AppText> : null}
        <Choice label="Tenure" value={`${months} months`} options={limits.tenures.map(t => `${t} months`)} onChange={v => setMonths(parseInt(v, 10))} />
        {q ? <Lines of={[[`${q.instalmentLabel ?? 'Installment'}, ${q.instalments} times`, formatMoney(q.instalment)], ['Customer gets after fees', formatMoney(q.netDisbursal)], ['Customer pays back in all', formatMoney(q.totalRepayable)]]} /> : <Load read={priced}>{() => null}</Load>}
        {errors.map(e => <InfoNote key={e} tone="danger">{e}</InfoNote>)}
        {q?.revisedKfsRequired ? <InfoNote tone="warning">{`These are not the terms the customer signed. ${loan.officer?.name ?? 'The agent'} takes a new KFS from the customer first.`}</InfoNote> : null}
        <AppTextInput title="Condition before the payout" optional maxLength={200} placeholder="Take the house photo again" value={condition} onChangeText={setCondition} />
      </SheetBody>
    </BottomSheet>
  );
};

/** 106. */
const SendBack: React.FC<{ loan: BranchLoan; onClose: () => void; onDone: () => void }> = ({ loan, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('sendLoanBack');
  const [fixes, setFixes] = useState<('INCOME' | 'APPLICATION')[]>([]);
  const [docs, setDocs] = useState<number[]>([]);
  const [reason, setReason] = useState('');
  const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter(y => y !== x) : [...list, x]);
  const retake = loan.documents.filter(d => d.documentId && d.status !== 'missing');
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title="Send back to the agent"
      footer={<AppButton variant="primary" icon="refresh" title="Send back" disabled={reason.trim().length < 5} loading={saving} onPress={() => save('sendLoanBack', { id: loan.application.id, reason: reason.trim(), fixes, documentIds: docs }, { done: onDone, refused: onClose })} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">{loan.officer?.name ?? 'The agent'} sees your note and fixes it. The customer then confirms again.</AppText>
        <AppText variant="sm" bold>What to go over again</AppText>
        <Toggle label="Household Income" value={fixes.includes('INCOME')} onValueChange={() => setFixes(flip(fixes, 'INCOME'))} />
        <Toggle label="Loan form" value={fixes.includes('APPLICATION')} onValueChange={() => setFixes(flip(fixes, 'APPLICATION'))} />
        {retake.map(d => <Toggle key={d.documentId} label={d.name} description="Take this document again" value={docs.includes(d.documentId!)} onValueChange={() => setDocs(flip(docs, d.documentId!))} />)}
        <AppTextInput title="Note to the agent" required multiline maxLength={1000} value={reason} onChangeText={setReason} />
      </SheetBody>
    </BottomSheet>
  );
};

/** The monthly household money as one bar: expenses, other installments, this loan, and what is left. */
const IncomeBar: React.FC<{ parts: [string, number, string][] }> = ({ parts }) => (
  <View style={st.income}>{parts.filter(([, n]) => n > 0).map(([k, n, color]) => <View key={k} style={{ flexGrow: n, backgroundColor: color }} />)}</View>
);

export const LoanFile: React.FC<{ route: { params: { id: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const { open: openFile } = useOpenFile();
  const { theme: { themeColor: c } } = useTheme();
  const { id } = route.params;
  const [sheet, setSheet] = useState<'approve' | 'back' | 'reject' | null>(null);
  const [all, setAll] = useState(false);
  const [doc, setDoc] = useState<LoanDoc | null>(null);
  const [refusing, setRefusing] = useState(false);
  const [waived, setWaived] = useState<{ id: number; text: string } | null>(null);
  const read = useRead('fetchLoan', { id }, l => l.application.id === id);
  const reviewing = useSaving('reviewDocument');
  // The approve sheet asks for other terms with the same API: when it closes, the file as it was asked comes back.
  const { reload } = read;
  useEffect(() => { if (!sheet) reload(); }, [sheet, reload]);

  const done = (text: string) => () => {
    setSheet(null);
    toast.show(text);
    nav.back();
  };
  const review = (d: LoanDoc, decision: 'Accepted' | 'Rejected', reason?: string) => save('reviewDocument', { id, docId: d.documentId!, decision, reason }, {
    done: () => {
      setDoc(null);
      setRefusing(false);
      toast.show(decision === 'Accepted' ? `${d.name} accepted` : 'Document rejected. Send the loan back for a new one.');
      reload();
    },
    refused: reload,
  });

  return (
    <Page
      title={read.data?.customer.name ?? 'Loan approval'}
      sub={read.data?.application.submittedAt ? `Loan approval, ${agoWord(read.data.application.submittedAt)}` : undefined}
      right={read.data ? [{ icon: 'user', onPress: () => nav.customer(read.data!.customer.id) }] : undefined}
      onRefresh={reload}
      refreshing={read.loading && !!read.data}
      footer={read.data && (read.data.canApprove || read.data.canSendBack) ? (() => {
        const failed = read.data.rules.filter(r => !r.ok);
        return (
          <Foot
            note={failed.length ? `Cannot be approved yet. Still open: ${failed[0].label}` : null}
            actions={[
              ...(read.data.canSendBack ? [{ label: 'Reject this loan', onPress: () => setSheet('reject') }, { label: 'Send back', variant: 'secondary' as const, onPress: () => setSheet('back') }] : []),
              ...(read.data.canApprove ? [{ label: 'Approve', icon: 'stamp' as const, disabled: failed.length > 0, onPress: () => setSheet('approve') }] : []),
            ]}
          />
        );
      })() : undefined}>
      <Load detail read={read}>
        {loan => {
          const failed = loan.rules.filter(r => !r.ok);
          const { income: i, bureau: b, quote: q } = loan;
          const surplus = i ? i.income - i.expenses - i.otherInstalments - i.thisLoan : 0;
          const accepted = loan.documents.filter(d => d.status === 'accepted').length;
          return (
            <>
              <Top
                label="Asks for"
                sum={formatINR(loan.asked.amount)}
                sub={loan.purpose ?? undefined}
                facts={[['Scheme', loan.asked.product], ['Installment', `${formatMoney(loan.asked.instalment)}${q ? `, ${q.instalments} times` : ''}`], ['Group', [loan.group?.name, loan.center?.name].filter(Boolean).join(', ')], ['Agent', loan.officer?.name ?? '']]}
              />
              {loan.decision ? <OnlyLook>{`${loan.decision.outcome === 'SANCTIONED' ? 'Approved' : loan.decision.outcome === 'SENT_BACK' ? 'Sent back to the agent' : 'Rejected'}${loan.decision.by ? ` by ${loan.decision.by}` : ''}.`}</OnlyLook> : null}
              {loan.decision?.conditions?.length ? (
                <>
                  <Title right={loan.decision.conditions.length}>Conditions</Title>
                  <Card style={layout.sheet}>
                    {loan.decision.conditions.map(x => {
                      const closed = x.status === 'Satisfied' || x.status === 'Waived';
                      return (
                        <React.Fragment key={x.id}>
                          <CheckRow ok={closed} open label={x.text} why={x.status ?? x.stage ?? null} />
                          {loan.canWaive && !closed ? <AppButton size="sm" variant="secondary" title="Waive" onPress={() => setWaived(x)} /> : null}
                        </React.Fragment>
                      );
                    })}
                  </Card>
                </>
              ) : null}
              {waived ? (
                <Reason
                  title="Waive the condition"
                  text={`${waived.text}. The loan can be paid without it. Write why, in 10 letters or more.`}
                  button="Waive"
                  min={10}
                  onClose={() => setWaived(null)}
                  onSave={reason => save('waiveCondition', { id, conditionId: waived.id, reason }, { done: () => { setWaived(null); toast.show('Condition waived'); reload(); }, refused: () => { setWaived(null); reload(); } })}
                />
              ) : null}
              {loan.makerBlocked ? <OnlyLook>You brought this customer in, so someone else decides this loan.</OnlyLook> : null}
              {failed.filter(r => r.key !== 'documents').map(r => <Alert key={r.key} title={r.label} text={r.detail ?? 'Send it back, or reject it.'} />)}

              {b ? <Tiles of={[['Score', b.score ?? '–', b.score && b.score > 700 ? 'success' : 'danger'], ['Other lenders', b.activeLenders], ['Other debt', whole(b.outstanding)], ['Asked in 90 days', b.enquiries90d]]} /> : null}

              {i ? (
                <>
                  <Title>Household Income, monthly</Title>
                  <Card><IncomeBar parts={[['Expenses', i.expenses, c.textMuted], ['Other installments', i.otherInstalments, c.tone.warning.solid], ['This loan', i.thisLoan, c.appColor], ['Surplus', Math.max(0, surplus), c.surface3]]} /></Card>
                  <Lines of={[['Income', formatINR(i.income)], ['Expenses', formatINR(i.expenses)], ['Other installments', formatINR(i.otherInstalments)], ['This loan', formatINR(i.thisLoan)], ['Surplus', whole(surplus), surplus < 0 ? 'danger' : 'success']]} />
                </>
              ) : null}

              <Title right={`${loan.rules.length - failed.length} of ${loan.rules.length} passed`}>Checks</Title>
              <Card style={layout.sheet}>
                {(all || failed.length ? loan.rules : loan.rules.slice(0, 3)).map(r => <CheckRow key={r.key} ok={r.ok} open={!r.ok && r.key === 'documents'} label={r.label} why={r.detail} />)}
                {!failed.length && loan.rules.length > 3 ? <Link onPress={() => setAll(!all)}>{all ? 'Show less' : `Show all ${loan.rules.length}`}</Link> : null}
              </Card>

              <Title right={`${accepted} of ${loan.documents.length} accepted`}>Documents</Title>
              <Docs>{loan.documents.map(d => <DocTile key={d.type} icon={docIcon(d.name)} name={d.name} status={DOC_STATE[d.status].label} tone={DOC_STATE[d.status].tone} onPress={() => setDoc(d)} />)}</Docs>

              <Title>Approval history</Title>
              <Trail of={loan.trail.map(t => [t.title, [t.by, t.at ? agoWord(t.at) : 'Not yet', t.note].filter(Boolean).join(', '), !!t.at])} />

              {sheet === 'approve' ? <Approve loan={loan} onClose={() => setSheet(null)} onDone={done('Loan approved')} /> : null}
              {sheet === 'back' ? <SendBack loan={loan} onClose={() => setSheet(null)} onDone={done('Loan sent back to the agent')} /> : null}
              {sheet === 'reject' ? (
                <Reason
                  title="Reject this loan"
                  text="The member leaves the group. The customer is told the reason you choose, not your note."
                  button="Reject"
                  options={{ label: 'What the customer is told', of: REJECT.map(([, label]) => label) }}
                  onClose={() => setSheet(null)}
                  onSave={(reason, pick) => save('rejectLoan', { id, reason, customerReasonCode: REJECT.find(([, label]) => label === pick)![0] }, { done: done('Loan rejected'), refused: () => setSheet(null) })}
                />
              ) : null}
              {doc && !refusing ? (
                <BottomSheet
                  visible
                  onClose={() => setDoc(null)}
                  title={doc.name}
                  footer={loan.canReviewDocuments && doc.status === 'uploaded' && doc.documentId ? (
                    <View style={layout.between}>
                      <AppButton variant="secondary" title="Reject" containerStyle={layout.flex} disabled={reviewing} onPress={() => setRefusing(true)} />
                      <AppButton variant="primary" icon="check" title="Accept" containerStyle={layout.flex} loading={reviewing} onPress={() => review(doc, 'Accepted')} />
                    </View>
                  ) : <AppButton variant="secondary" title="Close" onPress={() => setDoc(null)} />}>
                  <SheetBody>
                    {doc.status === 'missing' ? <AppText variant="sm" tone="muted">This document is not uploaded.</AppText> : (
                      // The photo itself: GET /mobile/customers/{id}/documents/{type}/file, opened with the phone's own viewer.
                      <AppButton variant="secondary" icon="eye" title="Open the document" onPress={() => openFile(ENDPOINTS.DOCUMENT_FILE(loan.customer.id, doc.type), doc.fileName ?? doc.name)} />
                    )}
                    {doc.note ? <AppText variant="xs" tone="muted">{doc.note}</AppText> : null}
                    {doc.reason ? <InfoNote tone="danger">{doc.reason}</InfoNote> : null}
                  </SheetBody>
                </BottomSheet>
              ) : null}
              {doc && refusing ? <Reason title={`Reject ${doc.name}`} button="Reject the document" onClose={() => setRefusing(false)} onSave={reason => review(doc, 'Rejected', reason)} /> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};

const st = StyleSheet.create({
  round: { width: rs(44), height: rs(44), borderRadius: rs(22), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.4 },
  center: { alignItems: 'center' },
  income: { flexDirection: 'row', height: rs(12), borderRadius: rs(6), overflow: 'hidden' },
});
