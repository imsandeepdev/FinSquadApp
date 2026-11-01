import React from 'react';
import { Pressable, View } from 'react-native';
import { AppButton, AppDropdown, AppIcon, AppText, Avatar, SectionCard, StatusChip } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { maskAadhaar, maskMobile } from '../../../../../utils/format';
import { CO_APPLICANT } from '../../const';
import { longDate } from '../utils';
import { styles } from './styles';

interface Props {
  /** Edit and + Add both open the co-applicant form. */
  onOpenForm: () => void;
}

const CHECKS = ['Consent', 'KYC', 'CB'];

/** The one required co-applicant: pick, edit or add, with the masked contact line and verification chips. */
const CoApplicantCard: React.FC<Props> = ({ onOpenForm }) => {
  const { theme: { themeColor } } = useTheme();
  const { name, relation, dob, occupation, mobile, aadhaarLast4 } = CO_APPLICANT;
  const option = `${name} (${relation.toLowerCase()})`;
  return (
    <SectionCard
      title="Co-applicant"
      titleStyle="bold"
      icon="users"
      meta={
        <Pressable onPress={onOpenForm} hitSlop={8}>
          <AppText variant="sm" bold style={styles.edit}>Edit</AppText>
        </Pressable>
      }
      bodyStyle={{ paddingTop: 2, gap: 0 }}>
      <View style={styles.pick}>
        <View style={{ flex: 1 }}>
          <AppDropdown value={name} options={[{ label: option, value: name }]} onSelect={() => {}} sheetTitle="Co-applicant" />
        </View>
        <AppButton variant="secondary" icon="plus" title="Add" onPress={onOpenForm} />
      </View>
      <View style={styles.person}>
        <Avatar name={name} size={40} />
        <View style={{ flex: 1 }}>
          <AppText variant="body" bold numberOfLines={1}>{name}</AppText>
          <AppText variant="xs" tone="muted" numberOfLines={2}>{`${relation} · ${longDate(dob)} · ${occupation}`}</AppText>
        </View>
      </View>
      <View style={styles.contacts}>
        <View style={styles.contact}>
          <AppIcon name="phone" size={18} color={themeColor.textMuted} />
          <AppText variant="sm" num numberOfLines={1}>{maskMobile(mobile)}</AppText>
        </View>
        <View style={styles.contact}>
          <AppIcon name="idcard" size={18} color={themeColor.textMuted} />
          <AppText variant="sm" num numberOfLines={1}>{maskAadhaar(aadhaarLast4)}</AppText>
        </View>
      </View>
      <View style={styles.chips}>
        {CHECKS.map(label => (
          <StatusChip key={label} label={label} tone="success" icon="check" size="sm" />
        ))}
      </View>
    </SectionCard>
  );
};

export default CoApplicantCard;
