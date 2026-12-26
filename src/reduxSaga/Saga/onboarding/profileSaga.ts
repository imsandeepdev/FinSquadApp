/** Onboarding · personal details and address (12, 13). */
import { onboardingApi } from '../../Request/onboarding';
import { AddressBody, PersonalBody } from '../../TypeRequest/onboarding';
import { fileSave } from './common';

export const savePersonal = fileSave<PersonalBody>('savePersonal', onboardingApi.savePersonal);

export const saveAddress = fileSave<AddressBody>('saveAddress', onboardingApi.saveAddress);
