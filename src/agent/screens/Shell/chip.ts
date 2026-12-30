import { ICONS, IconName } from '../../../common/components/AppIcon/icons';
import { StatusChipProps } from '../../../common/components/StatusChip';
import { CustomerChip } from '../../../reduxSaga/TypeRequest/customers/customersTypes';

const TONES = ['success', 'warning', 'danger', 'info', 'neutral', 'brand'];

/** Server chip ({ label, tone, icon }) to a StatusChip; unknown tones / icons fall back safely. */
export const toChip = (chip: CustomerChip): Pick<StatusChipProps, 'label' | 'icon'> & { tone: NonNullable<StatusChipProps['tone']> } => ({
  label: chip.label,
  tone: (TONES.includes(chip.tone) ? chip.tone : 'neutral') as NonNullable<StatusChipProps['tone']>,
  icon: chip.icon in ICONS ? (chip.icon as IconName) : undefined,
});
