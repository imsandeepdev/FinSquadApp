import React from 'react';
import { ListRow, SectionCard, StatusChip } from '../../../../common/components';
import { TrailStep } from '../../../../reduxSaga/TypeRequest/onboarding';
import { whenText } from '../../Shell/Home/view';

/**
 * "Approval trail" from the customer file's `trail` (24 Dec 2026): who did what and when, oldest first. A line without `at` is
 * still to come. Nothing is drawn before an application exists (`trail` null).
 */
const TrailCard: React.FC<{ trail: TrailStep[] | null | undefined }> = ({ trail }) =>
  trail?.length ? (
    <SectionCard title="Approval trail" titleStyle="bold" icon="activity" flush>
      {trail.map((t, i) => (
        <ListRow
          key={`${t.key}-${i}`}
          divider={i > 0}
          icon={t.at ? 'checkCircle' : 'clock'}
          tone={t.at ? 'success' : 'neutral'}
          title={t.title}
          subtitle={[[t.role, t.by].filter(Boolean).join(' · '), t.note].filter(Boolean).join('\n')}
          right={<StatusChip label={t.at ? whenText(t.at) : 'Waiting'} tone={t.at ? 'neutral' : 'warning'} keepCase size="sm" />}
        />
      ))}
    </SectionCard>
  ) : null;

export default TrailCard;
