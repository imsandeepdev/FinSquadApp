import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ActionBar, Banner, Card, CountBadge, Eyebrow, ScreenLayout } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import SyncRow from './SyncRow';
import { SYNC_ITEMS } from './const';
import { styles } from './styles';
import { SyncItem } from './types';

const records = (list: SyncItem[]) => list.reduce((n, i) => n + i.records, 0);

/** Route param `offline` (default true, as in the mockup) disables "Sync now". */
const SyncQueueScreen = () => {
  const navigation = useNavigation<any>();
  const offline: boolean = useRoute<any>().params?.offline ?? true;
  const [items, setItems] = useState(SYNC_ITEMS);
  const toast = useToast();

  const attention = items.filter(i => i.status !== 'pending');
  const pending = items.filter(i => i.status === 'pending');
  const total = records(items);

  const section = (title: string, list: SyncItem[]) => (
    <>
      <View style={styles.section}>
        <Eyebrow>{title}</Eyebrow>
        <CountBadge value={records(list)} />
      </View>
      <Card padded={false}>
        {list.map((item, i) => (
          <SyncRow
            key={item.id}
            item={item}
            divider={i > 0}
            onReview={() => navigation.navigate(MFI_ROUTES.INCOME_ASSESSMENT, { person: 'kamla' })}
            onKeepServer={() => {
              setItems(prev => prev.filter(x => x.id !== item.id));
              toast.show('Server copy kept');
            }}
          />
        ))}
      </Card>
    </>
  );

  return (
    <ScreenLayout
      title="Sync queue"
      subtitle={`Last synced 08:12 · ${offline ? 'offline now' : 'online'}`}
      banner={offline ? <Banner kind="offline" text={`Offline mode · ${total} records will sync when online`} /> : undefined}
      footer={
        <ActionBar
          hint={
            offline
              ? 'Sync now opens when you are back online'
              : total
                ? `Logout is blocked while ${total} records are not synced`
                : undefined
          }
          actions={[
            {
              label: 'Sync now',
              icon: offline ? 'wifiOff' : 'sync',
              disabled: offline || !pending.length,
              onPress: () => {
                setItems(attention);
                toast.show(`${records(pending)} records synced`);
              },
            },
          ]}
        />
      }>
      {attention.length ? section('Needs attention', attention) : null}
      {pending.length ? section('Pending', pending) : null}
    </ScreenLayout>
  );
};

export default SyncQueueScreen;
