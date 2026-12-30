import React, { useState } from 'react';
import { Image, Platform, Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import Svg, { Circle, Path } from 'react-native-svg';
import { AnimatedNumber, AppButton, AppIcon, AppText, Reveal, ScreenLayout, StatusChip } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { responsiveSize as rs } from '../../../../common/res';
import { livePhotoNeedsRetake, toUploadFile } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { onboardingRequests } from '../../../../reduxSaga/Slice/onboarding/onboardingSlice';
import FacePhoto from '../FacePhoto';
import FileGate from '../FileGate';
import { useApiError, useOnboarding, useOpenNext } from '../useOnboarding';
import { CAMERA_OPTIONS, GALLERY_OPTIONS, LIVENESS } from './const';
import { getStyles } from './styles';

/**
 * FACE_MATCH: take a live photo with the front camera and upload it (API 11, multipart).
 * The server answers 200 even when the face does not match: livePhoto.matched decides Use photo vs Retake.
 */
const FaceMatchScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor: c } } = useTheme();
  const insets = useSafeAreaInsets();
  const s = getStyles(c);
  const toast = useToast();
  const onApiError = useApiError();
  const openNext = useOpenNext();
  const { dispatch, file, call } = useOnboarding();
  const [uri, setUri] = useState<string | null>(null);
  const uploading = call('uploadLivePhoto').loading;

  if (!file) return <FileGate title="Live photo" />;

  const result = file.livePhoto;
  const matched = !!result && !livePhotoNeedsRetake(file);

  const upload = (r: ImagePickerResponse) => {
    const asset = r.assets?.[0];
    if (!asset?.uri) {
      if (r.errorCode) toast.show(r.errorMessage || "Couldn't open the camera. Check the camera permission in Settings.", { tone: 'danger' });
      return;
    }
    setUri(asset.uri);
    dispatch(onboardingRequests.uploadLivePhoto({ file: toUploadFile(asset, 'live.jpg') }, {
      onSuccess: saved => {
        if (livePhotoNeedsRetake(saved)) toast.show('The face did not match. Retake the photo in good light.', { tone: 'warning' });
      },
      onError: onApiError, // FILE_TOO_LARGE / FILE_TYPE_INVALID / KYC_ATTEMPT_LIMIT
    }));
  };
  const takePhoto = () => {
    try {
      launchCamera(CAMERA_OPTIONS, upload);
    } catch {
      toast.show('The camera is not available in this build.', { tone: 'warning' });
    }
  };
  // shortcut: gallery upload for testing on devices only; remove it before go-live (the face match needs a live photo).
  const pickFromGallery = () => {
    try {
      launchImageLibrary(GALLERY_OPTIONS, upload);
    } catch {
      toast.show('The gallery is not available in this build.', { tone: 'warning' });
    }
  };

  const takenAt = result?.takenAt
    ? new Date(result.takenAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <ScreenLayout
      inkStatusBar
      scroll={false}
      contentStyle={s.body}
      header={
        <View style={s.header}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close" style={s.iconBtn}>
            <AppIcon name="x" size={24} color={c.white} />
          </Pressable>
          <AppText variant="h" tone="inverse" style={s.title}>Live photo</AppText>
          <View style={s.iconBtn} />
        </View>
      }
      footer={
        <View style={[s.footer, { paddingBottom: rs(12) + (Platform.OS === 'ios' ? insets.bottom : 0) }]}>
          {matched ? (
            <>
              <AppButton title="Use photo" variant="primary" onPress={() => openNext(file)} />
              <Pressable onPress={takePhoto} disabled={uploading} hitSlop={8} accessibilityRole="button" style={s.retake}>
                <AppIcon name="refresh" size={16} color={c.white} />
                <AppText variant="sm" bold tone="inverse">Retake</AppText>
              </Pressable>
            </>
          ) : (
            <>
              <AppText variant="xs" align="center" style={s.muted}>
                {uploading ? 'Checking the face against the Aadhaar photo…' : 'Ask the customer to look at the camera, then blink'}
              </AppText>
              <View style={s.actions}>
                <View style={s.primary}>
                  <AppButton
                    title={result ? 'Retake photo' : 'Take photo'}
                    icon="camera"
                    variant="primary"
                    loading={uploading}
                    onPress={takePhoto}
                  />
                </View>
                <Pressable
                  onPress={pickFromGallery}
                  disabled={uploading}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Upload from gallery"
                  style={[s.gallery, uploading && s.galleryOff]}>
                  <AppIcon name="image" size={18} color={c.white} />
                  <AppText variant="caption" bold tone="inverse">Gallery</AppText>
                </Pressable>
              </View>
            </>
          )}
        </View>
      }>
      <View style={s.oval}>
        {uri ? (
          <Image source={{ uri }} style={s.photo} accessibilityLabel="Live photo" />
        ) : (
          <Svg width="70%" height="75%" viewBox="0 0 140 190">
            <Path d="M10 190c0-48 26-80 60-80s60 32 60 80z" fill="#4B3B52" />
            <Circle cx="70" cy="66" r="42" fill="#7A6352" />
          </Svg>
        )}
      </View>

      <View style={s.chips}>
        {LIVENESS.map(label =>
          // Green only for the server's answer on the photo shown, never while a retake is checked.
          result?.livenessPassed && !uploading ? (
            <Reveal key={label} distance={6}>
              <StatusChip label={label} tone="success" icon="check" size="lg" solid keepCase />
            </Reveal>
          ) : (
            <View key={label} style={s.chipPending}>
              <AppIcon name={result && !uploading ? 'x' : 'clock'} size={14} color={c.inkMuted} />
              <AppText variant="caption" bold style={s.muted}>{label}</AppText>
            </View>
          ),
        )}
      </View>

      <View style={s.compare}>
        <View style={s.compareRow}>
          <FacePhoto width={64} height={76} tone="warm" />
          <View style={s.score}>
            <AppText variant="caps" style={s.muted}>Face match</AppText>
            {result && !uploading ? (
              <AnimatedNumber variant="display" num value={result.score} format={n => `${Math.round(n)}%`} style={[s.scoreValue, matched && s.scoreOk]} />
            ) : (
              <AppText variant="display" num style={[s.scoreValue, s.muted]}>--</AppText>
            )}
            {uploading ? (
              <AppText variant="xs" style={s.muted}>Checking…</AppText>
            ) : result ? (
              <Reveal index={8} distance={6}>
                <StatusChip
                  label={matched ? 'Matched' : 'Not matched'}
                  tone={matched ? 'success' : 'danger'}
                  icon={matched ? 'check' : 'x'}
                  size="lg"
                  solid
                  keepCase
                />
              </Reveal>
            ) : (
              <AppText variant="xs" style={s.muted}>No photo yet</AppText>
            )}
          </View>
          <FacePhoto width={64} height={76} tone="cool" />
        </View>
        <View style={s.captions}>
          <AppText variant="caption" style={s.muted}>{takenAt ? `Live · ${takenAt}` : 'Live'}</AppText>
          <AppText variant="caption" style={s.muted}>{result ? `pass at ${result.pass}+` : ''}</AppText>
          <AppText variant="caption" style={s.muted}>Aadhaar photo</AppText>
        </View>
      </View>
    </ScreenLayout>
  );
};

export default FaceMatchScreen;
