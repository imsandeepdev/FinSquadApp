/** Onboarding · live photo (11). */
import { onboardingApi } from '../../Request/onboarding';
import { LivePhotoBody } from '../../TypeRequest/onboarding';
import { spotIfKnown } from '../../../common/utils/location';
import { fileSave } from './common';

// The group's 1 km check (29) measures from where the live photo was taken.
export const uploadLivePhoto = fileSave<LivePhotoBody>('uploadLivePhoto', async (id, body) => onboardingApi.livePhoto(id, { ...(await spotIfKnown()), ...body }));
