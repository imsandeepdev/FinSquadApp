/** Opens a receipt, statement, agreement or bank slip of the API. They need the login token, so a plain link would not work. */
import { Platform } from 'react-native';
import { apiRequest } from '../../reduxSaga/Request/common/apiRequest';
import { ApiError, DownloadedFile } from '../../reduxSaga/TypeRequest/common/apiTypes';

type BlobUtil = typeof import('react-native-blob-util').default;

// Loaded lazily so the JS still starts when the native module is missing (app not rebuilt, web prototype).
const blobUtil = (): BlobUtil | null => {
  try {
    return require('react-native-blob-util').default as BlobUtil;
  } catch {
    return null;
  }
};

const EXT: Record<string, string> = { 'text/html': 'html', 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
const problem = (message: string): ApiError => ({ status: 0, code: 'FILE_OPEN', message });

const folderOf = (util: BlobUtil) => `${util.fs.dirs.CacheDir}/loansetu-files`;

/** Removes the files opened before: they hold customer data. Called before each new one and at logout. */
export const clearOpenedFiles = async () => {
  const util = blobUtil();
  if (!util) return;
  try {
    await util.fs.unlink(folderOf(util));
  } catch {
    // Nothing was there.
  }
};

/** MediaStore downloads need no storage permission from Android 10 on. */
export const canSaveToDownloads = Platform.OS === 'android' && Number(Platform.Version) >= 29;

/**
 * Fetches `path` with the token and shows it in the phone's own viewer (from there it can be shared, printed or saved).
 * `save` puts it in the Downloads folder instead (Android 10+). Rejects with an ApiError.
 */
export const openFile = async (path: string, name: string, save = false): Promise<void> => {
  const util = blobUtil();
  if (!util) throw problem('Files cannot be opened in this build. Update the app.');
  const { base64, type } = await apiRequest<DownloadedFile>({ url: path, file: true });
  const fileName = `${name.replace(/[^\w-]+/g, '-')}.${EXT[type] ?? 'bin'}`;
  const target = `${folderOf(util)}/${fileName}`;
  try {
    await clearOpenedFiles();
    await util.fs.mkdir(folderOf(util));
    await util.fs.writeFile(target, base64, 'base64');
    if (save && canSaveToDownloads) await util.MediaCollection.copyToMediaStore({ name: fileName, parentFolder: 'LoanSetu', mimeType: type }, 'Download', target);
    else if (Platform.OS === 'ios') await util.ios.previewDocument(target);
    else await util.android.actionViewIntent(target, type);
  } catch {
    throw problem('Could not open the file. This phone may be full, or has no app for it.');
  }
};
