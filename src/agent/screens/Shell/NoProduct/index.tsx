import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { AppText, EmptyState, ScreenLayout } from '../../../../common/components';
import { TABS, goToTab } from '../../const';
import { BRANCH_MANAGER, OFFICER } from '../../mock';
import HeroHeader from '../HeroHeader';
import { AGENT } from './const';
import { styles } from './styles';

const NoProductScreen = () => {
  const navigation = useNavigation<any>();
  return (
    <ScreenLayout inkStatusBar contentStyle={styles.body} header={<HeroHeader name={AGENT.name} role={AGENT.role} />}>
      <EmptyState
        icon="briefcase"
        title="No product assigned to you yet"
        description="Ask your manager to assign a product. Until then you can’t add customers or applications."
        action={{ label: 'Check again', icon: 'refresh', onPress: () => goToTab(navigation, TABS.HOME) }}
      />
      <AppText variant="caption" tone="muted" align="center">
        {OFFICER.branch} · manager: {BRANCH_MANAGER.name}
      </AppText>
    </ScreenLayout>
  );
};

export default NoProductScreen;
