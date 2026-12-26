/** Onboarding API calls: 5, 7 to 16, plus customer file, edit and document view / delete. */
import { customerApi } from './customerApi';
import { consentApi } from './consentApi';
import { aadhaarApi } from './aadhaarApi';
import { livePhotoApi } from './livePhotoApi';
import { profileApi } from './profileApi';
import { kycApi } from './kycApi';
import { creditCheckApi } from './creditCheckApi';

export const onboardingApi = { ...customerApi, ...consentApi, ...aadhaarApi, ...livePhotoApi, ...profileApi, ...kycApi, ...creditCheckApi };
