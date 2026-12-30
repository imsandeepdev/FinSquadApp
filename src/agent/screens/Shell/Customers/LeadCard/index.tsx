import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card, ProgressAvatar, StatusChip } from '../../../../../common/components';
import { StatusChipProps } from '../../../../../common/components/StatusChip';
import { formatINR } from '../../../../../common/utils/format';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { AVATAR, getStyles } from './styles';

interface Props {
  name: string;
  /** Small line under the name; `link` parts (ids) are underlined. */
  meta: { text: string; link?: boolean }[];
  chip: StatusChipProps;
  amount?: number;
  /** Product name, or a muted status text when there is no amount yet. */
  product: string;
  /** Bureau score on the right; null = "No score"; omit to hide (applications). */
  score?: number | null;
  step: number;
  /** From the card (`totalSteps`); 10 when absent. */
  totalSteps?: number;
  note: string;
  /** Right end of the footer; a chevron when omitted. */
  date?: string;
  onPress?: () => void;
}

/** Spec bands used everywhere: 750+ excellent, 650+ good, 550+ fair, below poor. */
const band = (score: number) => (score >= 750 ? 'excellent' : score >= 650 ? 'good' : score >= 550 ? 'fair' : 'poor');

/** Customer / application card of the Customers tab: who, what, where it stands. */
const LeadCard: React.FC<Props> = ({ name, meta, chip, amount, product, score, step, totalSteps = 10, note, date, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const s = getStyles(c);
  return (
    <Card padded={false} onPress={onPress} style={s.card}>
      <View style={s.top}>
        <ProgressAvatar name={name} step={step} size={AVATAR} />
        <View style={s.who}>
          <AppText bold numberOfLines={1}>{name}</AppText>
          <View style={s.meta}>
            {meta.map((m, i) => (
              <React.Fragment key={m.text}>
                {i > 0 ? <AppText variant="xs" tone="muted">·</AppText> : null}
                <AppText variant="xs" tone="muted" bold={m.link} numberOfLines={1} num style={m.link ? s.link : undefined}>{m.text}</AppText>
              </React.Fragment>
            ))}
          </View>
        </View>
        <StatusChip {...chip} />
      </View>

      <View style={s.mid}>
        {amount !== undefined ? (
          <View style={s.amount}>
            <AppText bold num>{formatINR(amount)}</AppText>
            <AppText variant="xs" tone="muted" numberOfLines={1}>{product}</AppText>
          </View>
        ) : (
          <AppText variant="xs" tone="muted">{product}</AppText>
        )}
        {score !== undefined ? (
          <View style={s.score}>
            <View style={[s.swatch, score === null ? s.noScore : { backgroundColor: c.cibil[band(score)] }]} />
            <AppText bold={score !== null} tone={score === null ? 'muted' : 'default'} num>{score ?? 'No score'}</AppText>
          </View>
        ) : null}
      </View>

      <View style={s.bottom}>
        <View style={s.step}>
          <AppText variant="caption" num style={s.stepText}>Step {step} of {totalSteps}</AppText>
        </View>
        <AppText variant="xs" numberOfLines={1} style={s.note}>{note}</AppText>
        {date ? (
          <AppText variant="xs" tone="muted" num>{date}</AppText>
        ) : (
          <AppIcon name="chevRight" size={16} color={c.textSubtle} />
        )}
      </View>
    </Card>
  );
};

export default LeadCard;
