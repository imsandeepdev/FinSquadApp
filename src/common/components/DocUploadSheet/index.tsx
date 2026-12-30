import React from 'react';
import { Asset, launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';
import { errorCodes, isErrorWithCode, pick as pickFile, types } from '@react-native-documents/picker';
import AppText from '../AppText';
import BottomSheet from '../BottomSheet';
import Card from '../Card';
import { ListRow } from '../ListRow';
import { useToast } from '../../utils/provider/toastProvider';
import { motionEnabled } from '../../utils/motion';
import { styles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Name of the document: the sheet is titled "Upload <docName>". */
  docName: string;
  /** Called with the file uri of the photo that was taken or chosen, and the picker's asset (type, size, name). */
  onPicked: (uri: string, asset: Asset) => void;
  /** Hide the gallery: geo-tagged photos must be taken live. */
  cameraOnly?: boolean;
  /** The document takes a PDF (its `formats` list PDF): adds "Choose a PDF". */
  pdf?: boolean;
  /** Shows a "Remove" row (pass it when a file already exists). */
  onRemove?: () => void;
}

// Standard options for every document / photo pick in the app.
const PICKER_OPTIONS = {
  mediaType: 'photo' as const,
  quality: 0.7 as const,
  maxWidth: 1280,
  maxHeight: 1280,
};

/**
 * TEMP, REMOVE BEFORE RELEASE (added 26 Dec 2026 for testing): a geo-tagged photo must be taken live, but the simulator has no
 * camera, so a debug build also offers the gallery for it. Never true in a release build or under jest. To remove: delete this
 * constant and the row that uses it below.
 */
const GALLERY_FOR_TESTING = __DEV__ && typeof jest === 'undefined';

// The native module is missing until the app is rebuilt after installing the dependency: calling it throws.
const NATIVE_MODULE_MISSING_MSG = "Upload isn't wired into this build yet. Rebuild the app (pod install, then a full native build).";

/**
 * "Upload <document>" sheet with large options, "Take a photo", "Choose from gallery", "Choose a PDF" when the document takes one (and "Remove" for an
 * existing file). Cancel, picker errors and a missing native module are told by toast, never by Alert.
 */
const DocUploadSheet: React.FC<Props> = ({ visible, onClose, docName, onPicked, cameraOnly, pdf, onRemove }) => {
  const toast = useToast();

  const handle = (r: ImagePickerResponse) => {
    const asset = r.assets?.[0];
    if (asset?.uri) {
      onPicked(asset.uri, asset);
    } else if (r.errorCode) {
      toast.show(r.errorMessage || "Couldn't open the picker. Check the camera and photo permissions in Settings.", { tone: 'danger' });
    } else {
      toast.show('No photo added', { tone: 'info' });
    }
  };

  // A PDF goes up as the picker gives it, in the same shape as a photo (uri, type, fileName, fileSize).
  const choosePdf = async () => {
    try {
      const [f] = await pickFile({ type: [types.pdf] });
      if (f.hasRequestedType === false) return toast.show('That file is not a PDF', { tone: 'danger' });
      onPicked(f.uri, { uri: f.uri, type: f.type ?? 'application/pdf', fileName: f.name ?? undefined, fileSize: f.size ?? undefined });
    } catch (e) {
      if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) toast.show('No file added', { tone: 'info' });
      else toast.show(isErrorWithCode(e) ? e.message : NATIVE_MODULE_MISSING_MSG, { tone: 'danger' });
    }
  };

  const pick = (source: 'camera' | 'gallery' | 'pdf') => {
    onClose();
    const run = () => {
      if (source === 'pdf') return void choosePdf();
      try {
        (source === 'camera' ? launchCamera : launchImageLibrary)(PICKER_OPTIONS, handle);
      } catch {
        toast.show(NATIVE_MODULE_MISSING_MSG, { tone: 'warning' });
      }
    };
    // iOS cannot present the picker while the sheet's Modal is still on screen.
    if (motionEnabled()) {
      setTimeout(run, 350);
    } else {
      run();
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Upload ${docName}`}>
      <Card padded={false}>
        <ListRow icon="camera" title="Take a photo" subtitle="Use the phone camera" onPress={() => pick('camera')} />
        {cameraOnly ? null : (
          <ListRow divider icon="image" title="Choose from gallery" subtitle="Pick a clear photo from this phone" onPress={() => pick('gallery')} />
        )}
        {cameraOnly && GALLERY_FOR_TESTING ? (
          <ListRow divider icon="image" tone="warning" title="Choose from gallery (testing only)" subtitle="Debug builds only · remove before release" onPress={() => pick('gallery')} />
        ) : null}
        {pdf && !cameraOnly ? <ListRow divider icon="file" title="Choose a PDF" subtitle="A PDF file saved on this phone" onPress={() => pick('pdf')} /> : null}
        {onRemove ? (
          <ListRow
            divider
            icon="trash"
            tone="danger"
            title="Remove"
            subtitle="Delete the uploaded file"
            onPress={() => {
              onClose();
              onRemove();
            }}
          />
        ) : null}
      </Card>
      {cameraOnly ? (
        <AppText variant="xs" tone="muted" style={styles.note}>This photo is geo-tagged, so it has to be taken here and now.</AppText>
      ) : null}
    </BottomSheet>
  );
};

export default DocUploadSheet;
