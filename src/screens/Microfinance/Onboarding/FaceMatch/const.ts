/** The liveness checks the server's livenessPassed covers. */
export const LIVENESS = ['Face found', 'Blinked', 'Turned head'];

/** Front camera, small enough for a field network (API 11 takes up to 5 MB). */
export const CAMERA_OPTIONS = {
  mediaType: 'photo' as const,
  cameraType: 'front' as const,
  quality: 0.7 as const,
  maxWidth: 1080,
  maxHeight: 1080,
};

/** Temporary gallery upload (testing only; see FaceMatch). */
export const GALLERY_OPTIONS = {
  mediaType: 'photo' as const,
  quality: 0.7 as const,
  maxWidth: 1080,
  maxHeight: 1080,
  selectionLimit: 1,
};
