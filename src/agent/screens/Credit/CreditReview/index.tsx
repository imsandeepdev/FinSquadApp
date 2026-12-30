import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ActionBar, AnimatedNumber, AppIcon, AppText, Avatar, Card, InfoNote, NextStepCard, PhotoTile, Reveal, ScreenLayout, SectionCard } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR, formatNumber } from '../../../../common/utils/format';
import { TOTAL_STAGES, stageProps } from '../../const';
import { CREDIT_MANAGER, PEOPLE } from '../../mock';
import RoleTag from '../RoleTag';
import { BUREAU_TILES, EVIDENCE, EVIDENCE_NOTE, RULES, SUMMARY } from './const';
import { styles } from './styles';

/** Stage 7 · what the Credit Manager sees before deciding (173): summary, bureau, policy rules, field evidence. */
const CreditReviewScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const toast = useToast();
  const { appId } = PEOPLE.sunita;

  return (
    <ScreenLayout
      title="Review the file"
      subtitle={`Step 7 of ${TOTAL_STAGES} · ${appId} · ${CREDIT_MANAGER.name}`}
      stage={stageProps(7)}
      banner={<RoleTag />}
      footer={
        <ActionBar
          next="Sanction decision · approve, send back or reject"
          actions={[
            { label: 'Documents', onPress: () => toast.show('Document viewer opens here (demo)', { tone: 'info' }) },
            { label: 'Decide', onPress: () => navigation.navigate(MFI_ROUTES.CREDIT_DECISION) },
          ]}
        />
      }>
      <NextStepCard
        title="Review the file, then decide"
        description="Check the bureau score, the policy rules and the field photos. Then approve, send back or reject."
      />
      <Card>
        <View style={styles.summary}>
          <Avatar name={SUMMARY.name} size={48} />
          <View style={{ flex: 1 }}>
            <AppText variant="h2" numberOfLines={1}>{SUMMARY.name}</AppText>
            <AppText variant="xs" tone="muted" numberOfLines={1}>{SUMMARY.meta}</AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <AppText variant="h2" num>{SUMMARY.amount}</AppText>
            <AppText variant="xs" tone="muted">{SUMMARY.terms}</AppText>
          </View>
        </View>
      </Card>

      <View style={styles.tiles}>
        {BUREAU_TILES.map(t => (
          <Card key={t.label} padded={false} style={styles.tile}>
            <AnimatedNumber
              variant="h"
              num
              numberOfLines={1}
              adjustsFontSizeToFit
              value={t.value}
              format={n => (t.money ? formatINR(Math.round(n)) : formatNumber(n))}
            />
            <AppText variant="caption" tone="muted" numberOfLines={1}>{t.label}</AppText>
          </Card>
        ))}
      </View>

      <SectionCard title="Policy rules" titleStyle="bold" icon="clipboard" bodyStyle={styles.rules}>
        {RULES.map((rule, i) => (
          <Reveal key={rule.text} index={i} style={styles.rule}>
            <AppIcon name={rule.icon} size={18} color={themeColor.tone[rule.tone].fg} strokeWidth={2.2} />
            <AppText variant="sm" bold={rule.tone !== 'success'} tone={rule.tone === 'success' ? 'default' : rule.tone} style={{ flex: 1 }}>{rule.text}</AppText>
          </Reveal>
        ))}
      </SectionCard>

      <SectionCard title="Field evidence" titleStyle="bold" icon="camera">
        <View style={styles.photos}>
          {EVIDENCE.map(p => (
            <PhotoTile key={p.label} label={p.label} captured flagged={p.flagged} height={64} />
          ))}
        </View>
        <InfoNote icon="mapPin">{EVIDENCE_NOTE}</InfoNote>
      </SectionCard>
    </ScreenLayout>
  );
};

export default CreditReviewScreen;
