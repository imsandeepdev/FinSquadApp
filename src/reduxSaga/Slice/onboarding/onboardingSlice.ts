import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { StatusMap } from '../../TypeRequest/common/apiTypes';
import {
  AadhaarCard,
  AadhaarOtpBody,
  AadhaarOtpResponse,
  AadhaarVerifyBody,
  AddressBody,
  CreateCustomerBody,
  CreateCustomerResponse,
  CreditCheckResponse,
  CustomerFile,
  DocumentType,
  DocumentUploadArgs,
  KycIdsBody,
  KycIdsResponse,
  LivePhotoBody,
  OtpSendResponse,
  OtpVerifyBody,
  PersonalBody,
  UpdateCustomerBody,
} from '../../TypeRequest/onboarding';
import { apiAction, statusReducers } from '../common/apiStatus';
import { sessionCleared } from '../auth/authSlice';

/**
 * Every call except createCustomer and getCustomer works on the open customer (state.customerId),
 * so screens never pass :id. Open a customer with createCustomer (5) or getCustomer (resume).
 */
export const onboardingRequests = {
  /** 89. NEW_CUSTOMER: the Aadhaar OTP of a new customer. */
  newAadhaarOtp: apiAction<AadhaarOtpBody, AadhaarOtpResponse>('onboarding/newAadhaarOtp'),
  /** 90. NEW_CUSTOMER: the card to check with the customer. The screen keeps it; the store does not (it has her photo). */
  newAadhaarVerify: apiAction<AadhaarVerifyBody, AadhaarCard>('onboarding/newAadhaarVerify'),
  /** 5. NEW_CUSTOMER Save. */
  createCustomer: apiAction<CreateCustomerBody, CreateCustomerResponse>('onboarding/createCustomer'),
  /** Open / refresh a customer's file (resume from the list or CUSTOMER_ONBOARDING). */
  getCustomer: apiAction<number, CustomerFile>('onboarding/getCustomer'),
  /** NEW_CUSTOMER pen icon: only the changed fields. */
  updateCustomer: apiAction<UpdateCustomerBody, CustomerFile>('onboarding/updateCustomer'),
  /** 7. Send OTP / Resend. */
  sendOtp: apiAction<void, OtpSendResponse>('onboarding/sendOtp'),
  /** 8. Verify OTP + consents. */
  verifyOtp: apiAction<OtpVerifyBody, CustomerFile>('onboarding/verifyOtp'),
  /** 9. Aadhaar Send OTP. */
  sendAadhaarOtp: apiAction<AadhaarOtpBody, AadhaarOtpResponse>('onboarding/sendAadhaarOtp'),
  /** 10. Aadhaar Verify OTP; verificationId comes from the 9 response kept in state. */
  verifyAadhaarOtp: apiAction<string, CustomerFile>('onboarding/verifyAadhaarOtp'),
  /** 11. After the photo is taken. */
  uploadLivePhoto: apiAction<LivePhotoBody, CustomerFile>('onboarding/uploadLivePhoto'),
  /** 12. */
  savePersonal: apiAction<PersonalBody, CustomerFile>('onboarding/savePersonal'),
  /** 13. */
  saveAddress: apiAction<AddressBody, CustomerFile>('onboarding/saveAddress'),
  /** 14. */
  saveKycIds: apiAction<KycIdsBody, KycIdsResponse>('onboarding/saveKycIds'),
  /** 15. One per photo. */
  uploadDocument: apiAction<DocumentUploadArgs, CustomerFile>('onboarding/uploadDocument'),
  /** Remove a photo. */
  deleteDocument: apiAction<DocumentType, CustomerFile>('onboarding/deleteDocument'),
  /** 16. Run credit check. */
  runCreditCheck: apiAction<void, CreditCheckResponse>('onboarding/runCreditCheck'),
};

export type OnboardingApiKey = keyof typeof onboardingRequests;

export interface OnboardingState {
  customerId: number | null;
  file: CustomerFile | null;
  /** 5 answered 200: this agent had started the customer before. */
  resumed: boolean;
  /** 7: masked number and resend timer. */
  otp: OtpSendResponse | null;
  /** 9: verificationId for 10. */
  aadhaarOtp: AadhaarOtpResponse | null;
  /** 14: why the PAN did not verify, else null. */
  panMessage: string | null;
  /** 16: the bureau report was reused. */
  reusedReport: boolean;
  status: StatusMap<OnboardingApiKey>;
}

const initialState: OnboardingState = {
  customerId: null,
  file: null,
  resumed: false,
  otp: null,
  aadhaarOtp: null,
  panMessage: null,
  reusedReport: false,
  status: {},
};

const onboardingSlice = createSlice({
  name: 'onboarding',
  initialState,
  reducers: {
    ...statusReducers<OnboardingApiKey>(),
    fileLoaded(state, { payload }: PayloadAction<CustomerFile>) {
      if (state.customerId !== payload.customer.id) {
        // Another customer: drop the previous one's OTP and extras.
        Object.assign(state, initialState, { status: state.status });
      }
      state.customerId = payload.customer.id;
      state.file = payload;
    },
    resumedSet(state, { payload }: PayloadAction<boolean>) {
      state.resumed = payload;
    },
    otpSent(state, { payload }: PayloadAction<OtpSendResponse>) {
      state.otp = payload;
    },
    aadhaarOtpSent(state, { payload }: PayloadAction<AadhaarOtpResponse | null>) {
      state.aadhaarOtp = payload;
    },
    panMessageSet(state, { payload }: PayloadAction<string | null>) {
      state.panMessage = payload;
    },
    reusedReportSet(state, { payload }: PayloadAction<boolean>) {
      state.reusedReport = payload;
    },
    /** NEW_CUSTOMER opened for a new customer. */
    resetOnboarding: () => initialState,
  },
  extraReducers: builder => {
    builder.addCase(sessionCleared, () => initialState);
  },
});

export const onboardingActions = onboardingSlice.actions;
export default onboardingSlice.reducer;
