import React from 'react';
import { Callout, Card, ListRow, ScreenLayout } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { useNavigation } from '@react-navigation/native';
import { useAppSelector } from '../../../../reduxSaga/Store';
import CallButton from '../../CallButton';

/**
 * Help: the Branch Manager of the officer's branch (`user.branchManager` of login and profile) with a Call button, and the way to
 * the loan journey guide. No manager, or no mobile for one: no button, the officer asks at the branch.
 */
const HelpScreen = () => {
  const navigation = useNavigation<any>();
  const user = useAppSelector(s => s.auth.user);
  const manager = user?.branchManager;
  return (
    <ScreenLayout title="Help" subtitle={user?.branch ?? undefined}>
      {manager ? (
        <Card padded={false}>
          <ListRow
            icon="user"
            title={manager.name}
            subtitle="Your Branch Manager"
            right={manager.mobile ? <CallButton phone={manager.mobile} /> : undefined}
          />
        </Card>
      ) : (
        <Callout tone="info" icon="info" title="Ask at your branch" description="No Branch Manager is set for your branch yet." />
      )}
      <Card padded={false}>
        <ListRow
          icon="navigation"
          title="How the loan journey works"
          subtitle="10 stages · who does what"
          chevron
          onPress={() => navigation.navigate(MFI_ROUTES.JOURNEY_GUIDE)}
        />
      </Card>
    </ScreenLayout>
  );
};

export default HelpScreen;
