import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, AppTextInput, NextStepCard, ScreenLayout } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useDiscardGuard } from '../../../../common/utils/hooks/useDiscardGuard';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { meetingLine } from '../../../../reduxSaga/Helper/group/groupHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/group/groupSlice';
import { useAppSelector } from '../../../../reduxSaga/Store';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { stageProps, STEP } from '../../const';
import SaveError from '../../Onboarding/SaveError';
import { useFormError } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';

/**
 * Create a group in a center (route param `centerId`): its name (28). The group then opens with its "Add members" list, which the
 * server builds per group (who can join, and why the others cannot).
 */
const ApiCreateGroup = () => {
  const navigation = useNavigation<any>();
  const centerId: number = useRoute<any>().params?.centerId;
  const toast = useToast();
  const { formError, report, clearFormError } = useFormError();
  const { dispatch, call } = useGroupApi();
  const center = useAppSelector(s => (s.center.center?.id === centerId ? s.center.center : s.center.centers.find(c => c.id === centerId)));
  // The step bar only while a customer's loan is at its group step in this center; from the Centers menu there is none.
  const forCustomer = useAppSelector(s => s.onboarding.file?.center?.id === centerId && s.onboarding.file?.nextAction?.screen === 'GROUP');
  const creating = call('createGroup');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { allowLeave } = useDiscardGuard(!!name.trim());

  const create = () =>
    dispatch(
      groupRequests.createGroup(
        { centerId, name },
        {
          onSuccess: g => {
            toast.show(`Group created · ${g.name}`);
            allowLeave();
            navigation.replace(MFI_ROUTES.GROUP, { groupId: g.id, add: true });
          },
          onError: (e: ApiError) => {
            if (isSessionError(e)) return;
            const atName = e.code === 'GROUP_NAME_TAKEN' || !!e.fields?.name;
            if (atName) setError(e.fields?.name ?? e.message);
            report(e, atName);
          },
        },
      ),
    );

  return (
    <ScreenLayout
      title="Create a group"
      subtitle={forCustomer ? `Step ${STEP.group} of 10 · ${center?.name ?? 'Center'}` : center?.name ?? 'Center'}
      stage={forCustomer ? stageProps(STEP.group) : undefined}
      closeIcon
      footer={
        <ActionBar
          next="Add members"
          hint={formError ? <SaveError error={formError} onClose={clearFormError} /> : name.trim() ? undefined : 'Enter the group name'}
          actions={[{ label: 'Create group', icon: 'users', disabled: !name.trim(), loading: creating.loading, onPress: create }]}
        />
      }>
      <NextStepCard title="Give the group a name" description={`It meets at ${center?.name ?? 'this center'}${center ? ` · ${meetingLine(center)}` : ''}.`} />
      <AppTextInput
        title="Group name"
        required
        placeholder="e.g. Durga Mahila"
        value={name}
        onChangeText={n => {
          setName(n);
          setError(null);
        }}
        maxLength={200}
        isError={!!error}
        errorMessage={error ?? ''}
        helperText="Members in a group should live close together and trust each other."
      />
    </ScreenLayout>
  );
};

export default ApiCreateGroup;
