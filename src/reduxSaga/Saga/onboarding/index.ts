import { takeEvery, takeLatest, takeLeading } from 'redux-saga/effects';
import { onboardingActions, onboardingRequests } from '../../Slice/onboarding/onboardingSlice';
import { refreshStaleConsents, refreshStaleFile } from './common';
import { createCustomer, getCustomer, updateCustomer } from './customerSaga';
import { sendOtp, verifyOtp } from './consentSaga';
import { newAadhaarOtp, newAadhaarVerify, sendAadhaarOtp, verifyAadhaarOtp } from './aadhaarSaga';
import { uploadLivePhoto } from './livePhotoSaga';
import { saveAddress, savePersonal } from './profileSaga';
import { deleteDocument, saveKycIds, uploadDocument } from './kycSaga';
import { runCreditCheck } from './creditCheckSaga';
export * from './common';

export default function* onboardingSaga() {
  // Reads: latest wins. Saves: takeLeading ignores a double tap while the first save runs.
  yield takeLatest(onboardingRequests.getCustomer.type, getCustomer);
  yield takeLeading(onboardingRequests.createCustomer.type, createCustomer);
  yield takeLeading(onboardingRequests.updateCustomer.type, updateCustomer);
  yield takeLeading(onboardingRequests.sendOtp.type, sendOtp);
  yield takeLeading(onboardingRequests.verifyOtp.type, verifyOtp);
  yield takeLeading(onboardingRequests.newAadhaarOtp.type, newAadhaarOtp);
  yield takeLeading(onboardingRequests.newAadhaarVerify.type, newAadhaarVerify);
  yield takeLeading(onboardingRequests.sendAadhaarOtp.type, sendAadhaarOtp);
  yield takeLeading(onboardingRequests.verifyAadhaarOtp.type, verifyAadhaarOtp);
  yield takeLeading(onboardingRequests.uploadLivePhoto.type, uploadLivePhoto);
  yield takeLeading(onboardingRequests.savePersonal.type, savePersonal);
  yield takeLeading(onboardingRequests.saveAddress.type, saveAddress);
  yield takeLeading(onboardingRequests.saveKycIds.type, saveKycIds);
  // Each photo is its own upload: none may be dropped.
  yield takeEvery(onboardingRequests.uploadDocument.type, uploadDocument);
  yield takeEvery(onboardingRequests.deleteDocument.type, deleteDocument);
  yield takeLeading(onboardingRequests.runCreditCheck.type, runCreditCheck);
  yield takeEvery(onboardingActions.apiFail.type, refreshStaleConsents);
  yield takeEvery(onboardingActions.apiFail.type, refreshStaleFile);
}
