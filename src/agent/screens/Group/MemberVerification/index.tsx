import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppButton, AppIcon, AppText, BottomSheet, Card, DocUploadSheet, PhotoTile, StatusChip, SuccessBurst } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { distanceLabel } from '../AddMembers/const';
import { getVerification, setVerification, useVerifications } from '../groupStore';
import { MAX_DISTANCE_M, VERIFY_ITEMS, Verification, VerifyKey, doneCount, isDone, isVerified, missingLine } from '../verification';
import { getStyles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** APP- id of the customer (the name for the demo groups). */
  memberKey: string;
  name: string;
  /** Metres from the customer's house to the group's meeting point: what the house photo's geo-tag will read. */
  distanceM?: number;
}

type PhotoKey = 'idProof' | 'housePhoto';
const isPhotoKey = (key: VerifyKey): key is PhotoKey => key === 'idProof' || key === 'housePhoto';

/** What each mock capture does and says. */
const DONE_TOAST: Record<VerifyKey, string> = {
  aadhaar: 'Aadhaar verified by OTP',
  livePhoto: 'Live photo saved · face match 96%',
  housePhoto: 'House photo saved',
  idProof: 'Voter ID uploaded',
  creditCheck: 'Credit check done · no overdue loans',
};

/** Pill for a customer's checks: "Verified" or "3 of 5 checks" (tap to complete them when `onPress` is given). */
export const VerifyChip: React.FC<{ memberKey: string; onPress?: () => void; missing?: boolean }> = ({ memberKey, onPress, missing }) => {
  useVerifications();
  const v = getVerification(memberKey);
  const ok = isVerified(v);
  const chip = ok ? (
    <StatusChip label="Verified" tone="success" icon="shieldCheck" size="sm" />
  ) : (
    <StatusChip label={missing ? missingLine(v) : `${doneCount(v)} of ${VERIFY_ITEMS.length} checks`} tone="warning" icon="alert" size="sm" keepCase={missing} />
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Verification · ${memberKey}`}>{chip}</Pressable> : chip;
};

/**
 * The five checks one customer needs before the group may go to the Branch Manager. Every row has one real action
 * that changes the stored state (demo captures): Aadhaar OTP, live photo, house photo (geo-tagged, within 1 km), Voter ID, credit check.
 */
const MemberVerification: React.FC<Props> = ({ visible, onClose, memberKey, name, distanceM = 420 }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const [burst, setBurst] = useState(false);
  // The two checks that take a photo open the picker; `key` stays while the sheet slides out.
  const [picker, setPicker] = useState<{ key: PhotoKey; open: boolean }>({ key: 'idProof', open: false });
  useVerifications();
  const v = getVerification(memberKey);
  const verified = isVerified(v);

  const capture = (key: VerifyKey) => {
    const patch: Partial<Verification> = key === 'housePhoto' ? { housePhoto: distanceM } : { [key]: true };
    const tooFar = key === 'housePhoto' && distanceM > MAX_DISTANCE_M;
    setVerification(memberKey, patch);
    toast.show(tooFar ? `House is ${distanceLabel(distanceM)} away · must be within 1 km` : DONE_TOAST[key], { tone: tooFar ? 'warning' : 'success' });
    if (isVerified({ ...v, ...patch })) setBurst(true);
  };
  const close = () => {
    setBurst(false);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title={`Verify · ${name}`}
      meta={verified ? <StatusChip label="Verified" tone="success" icon="shieldCheck" size="sm" /> : <StatusChip label={`${doneCount(v)} of ${VERIFY_ITEMS.length}`} tone="warning" size="sm" />}
      footer={<AppButton variant="primary" size="lg" title="Close" onPress={close} />}>
      {burst && verified ? (
        <View style={s.done}>
          <SuccessBurst size={52} />
          <View style={s.doneText}>
            <AppText variant="sm" bold>{`${name} is fully verified`}</AppText>
            <AppText variant="xs" tone="muted">All 5 checks are done.</AppText>
          </View>
        </View>
      ) : null}
      <Card padded={false}>
        {VERIFY_ITEMS.map((item, i) => {
          const ok = isDone(v, item.key);
          const house = item.key === 'housePhoto';
          const taken = house && v.housePhoto !== undefined;
          const far = taken && !ok;
          return (
            <View key={item.key} style={[s.row, i > 0 && s.divider]}>
              <View style={s.head}>
                <AppIcon name={ok ? 'checkCircle' : 'alert'} size={18} color={ok ? themeColor.tone.success.fg : themeColor.tone.warning.fg} />
                <AppText variant="sm" bold style={s.label}>{item.label}</AppText>
                <StatusChip label={ok ? 'Done' : far ? `Too far · ${distanceLabel(v.housePhoto ?? 0)}` : 'Missing'} tone={ok ? 'success' : 'warning'} size="sm" keepCase={far} />
              </View>
              {taken ? (
                <View style={s.photo}>
                  <PhotoTile label="House" captured height={64} badge={`Geo-tagged · ${distanceLabel(v.housePhoto ?? 0)}`} flagged={far} />
                </View>
              ) : null}
              {ok ? null : (
                <View style={s.action}>
                  <AppButton variant="tonal" size="sm" icon={house ? 'camera' : 'check'} title={far ? 'Retake house photo' : item.action} onPress={() => (isPhotoKey(item.key) ? setPicker({ key: item.key, open: true }) : capture(item.key))} />
                </View>
              )}
            </View>
          );
        })}
      </Card>
      <DocUploadSheet
        visible={picker.open}
        onClose={() => setPicker(p => ({ ...p, open: false }))}
        docName={VERIFY_ITEMS.find(i => i.key === picker.key)?.missing ?? ''}
        cameraOnly={picker.key === 'housePhoto'}
        onPicked={() => capture(picker.key)}
      />
    </BottomSheet>
  );
};

export default MemberVerification;
