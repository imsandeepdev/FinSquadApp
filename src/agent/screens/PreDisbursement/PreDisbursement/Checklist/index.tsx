import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppButton, AppIcon, AppText, RingProgress, SectionCard, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { ChecklistItem, OWNER_LABEL } from '../const';
import { getStyles } from './styles';

interface Props {
  items: ChecklistItem[];
  /** Operations view: one plain list, title only, no owner or action. */
  compact?: boolean;
  onAction?: (action: NonNullable<ChecklistItem['action']>) => void;
}

/** Sum of checks a row stands for; skipped rows do not count. */
export const checklistCount = (items: ChecklistItem[]) => {
  const weight = (it: ChecklistItem) => it.count ?? 1;
  const counted = items.filter(it => it.status !== 'skip');
  return {
    done: counted.filter(it => it.status === 'done').reduce((n, it) => n + weight(it), 0),
    total: counted.reduce((n, it) => n + weight(it), 0),
  };
};

/**
 * Pre-disbursement checklist (S92) in two labelled groups, so the officer sees at once what is theirs:
 * "Your actions" and "Done by others". Every row has an owner chip, a status dot and an action or status chip.
 */
const Checklist: React.FC<Props> = ({ items, compact, onAction }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);

  const dot = (it: ChecklistItem) => {
    const style = { done: s.dotDone, current: s.dotCurrent, pending: s.dotPending, skip: s.dotSkip, failed: s.dotFailed }[it.status];
    const color = { done: themeColor.tone.success.fg, current: themeColor.appColor, pending: themeColor.textMuted, skip: themeColor.textSubtle, failed: themeColor.tone.danger.fg }[it.status];
    return (
      <View style={[s.dot, compact && s.dotCompact, style]}>
        <AppIcon name={it.status === 'done' ? 'check' : it.status === 'failed' ? 'alert' : it.icon ?? 'clock'} size={compact ? 14 : 16} color={color} strokeWidth={2.4} />
      </View>
    );
  };

  const right = (it: ChecklistItem) => {
    if (compact) return null;
    if (it.status === 'done') return <StatusChip label="Done" tone="success" icon="shieldCheck" size="sm" />;
    if (it.status === 'skip') return <StatusChip label="Not needed" tone="neutral" icon="minus" size="sm" dashed />;
    if (it.action) return <AppButton variant="tonal" size="sm" title={it.action.label} onPress={() => onAction?.(it.action!)} />;
    if (it.status === 'failed') return <StatusChip label="Failed" tone="danger" icon="xCircle" size="sm" />;
    return it.owner === 'you' ? (
      <StatusChip label="Your turn" tone="info" icon="user" size="sm" />
    ) : (
      <StatusChip label="Waiting" tone="warning" icon="clock" size="sm" />
    );
  };

  const row = (it: ChecklistItem, i: number) => (
    <View key={it.key} style={[s.row, compact && s.rowCompact, i > 0 && s.divider]}>
      {dot(it)}
      <View style={s.text}>
        <AppText variant="sm" bold={!compact} numberOfLines={2}>{it.title}</AppText>
        {compact ? null : (
          <View style={s.metaRow}>
            <StatusChip label={OWNER_LABEL[it.owner]} tone={it.owner === 'you' ? 'info' : 'neutral'} size="sm" />
            <AppText variant="xs" tone="muted" numberOfLines={2} style={s.metaText}>{it.meta}</AppText>
          </View>
        )}
      </View>
      {right(it)}
    </View>
  );

  const progress = (list: ChecklistItem[]) => {
    const { done, total } = checklistCount(list);
    return (
      <View style={s.progress}>
        <RingProgress percent={total ? (done / total) * 100 : 0} size={22} stroke={3} tone="success" />
        <AppText variant="sm">
          <AnimatedNumber variant="sm" bold num value={done} format={n => `${Math.round(n)} of ${total}`} /> done
        </AppText>
      </View>
    );
  };

  if (compact) {
    const { done, total } = checklistCount(items);
    return (
      <SectionCard
        title="Checklist"
        icon="clipboard"
        titleStyle="bold"
        flush
        meta={<StatusChip label={`${done} of ${total}`} tone="success" icon="check" size="sm" />}>
        {items.map(row)}
      </SectionCard>
    );
  }

  const groups = [
    { title: 'Your actions', icon: 'user' as const, list: items.filter(it => it.owner === 'you') },
    { title: 'Done by others (customer, operations)', icon: 'users' as const, list: items.filter(it => it.owner !== 'you') },
  ].filter(g => g.list.length > 0);

  return (
    <View style={s.groups}>
      {groups.map(g => (
        <SectionCard key={g.title} title={g.title} icon={g.icon} titleStyle="bold" flush meta={progress(g.list)}>
          {g.list.map(row)}
        </SectionCard>
      ))}
    </View>
  );
};

export default Checklist;
