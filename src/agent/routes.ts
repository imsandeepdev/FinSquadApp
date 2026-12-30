import React from 'react';
import { MFI_ROUTES } from '../common/utils/const';
import HomeScreen from './screens/Shell/Home';
import SyncQueueScreen from './screens/Shell/SyncQueue';
import WorklistScreen from './screens/Shell/Worklist';
import CustomersScreen from './screens/Shell/Customers';
import MoreScreen from './screens/Shell/More';
import ProfileScreen from './screens/Shell/Profile';
import NoProductScreen from './screens/Shell/NoProduct';
import JourneyGuideScreen from './screens/Shell/JourneyGuide';
import NotificationsScreen from './screens/Shell/Notifications';
import HelpScreen from './screens/Shell/Help';
import MyProfileScreen from './screens/Shell/MyProfile';
import NewCustomerScreen from './screens/Onboarding/NewCustomer';
import CustomerOnboardingScreen from './screens/Onboarding/CustomerOnboarding';
import ConsentScreen from './screens/Onboarding/Consent';
import AadhaarKycScreen from './screens/Onboarding/AadhaarKyc';
import FaceMatchScreen from './screens/Onboarding/FaceMatch';
import PersonalDetailsScreen from './screens/Onboarding/PersonalDetails';
import AddressScreen from './screens/Onboarding/Address';
import OtherKycScreen from './screens/Onboarding/OtherKyc';
import CreditCheckScreen from './screens/Onboarding/CreditCheck';
import ApplicationHubScreen from './screens/Application/ApplicationHub';
import LoanApplicationScreen from './screens/Application/LoanApplication';
import CentersScreen from './screens/Center/Centers';
import CenterFormScreen from './screens/Center/CenterForm';
import CenterDetailScreen from './screens/Center/CenterDetail';
import GroupScreen from './screens/Group/Group';
import CreateGroupScreen from './screens/Group/CreateGroup';
import GroupPledgeScreen from './screens/Group/GroupPledge';
import CgtSessionScreen from './screens/Group/CgtSession';
import GrtRequestScreen from './screens/Group/GrtRequest';
import GrtRequestsScreen from './screens/Group/GrtRequests';
import GrtConductScreen from './screens/Group/GrtConduct';
import IncomeAssessmentScreen from './screens/Income/IncomeAssessment';
import KfsScreen from './screens/Confirmation/Kfs';
import ApplicationStatusScreen from './screens/Credit/ApplicationStatus';
import CreditReviewScreen from './screens/Credit/CreditReview';
import CreditDecisionScreen from './screens/Credit/CreditDecision';
import PreDisbursementScreen from './screens/PreDisbursement/PreDisbursement';
import RevisedKfsScreen from './screens/PreDisbursement/RevisedKfs';
import MandateScreen from './screens/PreDisbursement/Mandate';
import EsignScreen from './screens/PreDisbursement/Esign';
import PayoutsScreen from './screens/Disbursement/Payouts';
import CashScreen from './screens/Repayment/Cash';
import MyReceiptsScreen from './screens/Repayment/MyReceipts';
import CentreDeclarationScreen from './screens/PreDisbursement/CentreDeclaration';
import DisbursementScreen from './screens/Disbursement/Disbursement';
import CollectScreen from './screens/Repayment/Collect';
import CenterMeetingScreen from './screens/Repayment/CenterMeeting';
import ReceiptScreen from './screens/Repayment/Receipt';
import CloseMeetingScreen from './screens/Repayment/CloseMeeting';
import OverdueScreen from './screens/Repayment/Overdue';
import LoanAccountScreen from './screens/Repayment/LoanAccount';
import RepeatLoanScreen from './screens/Repayment/RepeatLoan';

export const MFI_SCREENS: { name: string; component: React.ComponentType<any> }[] = [
  { name: MFI_ROUTES.HOME, component: HomeScreen },
  { name: MFI_ROUTES.SYNC_QUEUE, component: SyncQueueScreen },
  { name: MFI_ROUTES.WORKLIST, component: WorklistScreen },
  { name: MFI_ROUTES.CUSTOMERS, component: CustomersScreen },
  { name: MFI_ROUTES.MORE, component: MoreScreen },
  { name: MFI_ROUTES.PROFILE, component: ProfileScreen },
  { name: MFI_ROUTES.MY_PROFILE, component: MyProfileScreen },
  { name: MFI_ROUTES.NO_PRODUCT, component: NoProductScreen },
  { name: MFI_ROUTES.JOURNEY_GUIDE, component: JourneyGuideScreen },
  { name: MFI_ROUTES.NOTIFICATIONS, component: NotificationsScreen },
  { name: MFI_ROUTES.HELP, component: HelpScreen },
  { name: MFI_ROUTES.NEW_CUSTOMER, component: NewCustomerScreen },
  { name: MFI_ROUTES.CUSTOMER_ONBOARDING, component: CustomerOnboardingScreen },
  { name: MFI_ROUTES.CONSENT, component: ConsentScreen },
  { name: MFI_ROUTES.AADHAAR_KYC, component: AadhaarKycScreen },
  { name: MFI_ROUTES.FACE_MATCH, component: FaceMatchScreen },
  { name: MFI_ROUTES.PERSONAL_DETAILS, component: PersonalDetailsScreen },
  { name: MFI_ROUTES.ADDRESS, component: AddressScreen },
  { name: MFI_ROUTES.OTHER_KYC, component: OtherKycScreen },
  { name: MFI_ROUTES.CREDIT_CHECK, component: CreditCheckScreen },
  { name: MFI_ROUTES.APPLICATION_HUB, component: ApplicationHubScreen },
  { name: MFI_ROUTES.LOAN_APPLICATION, component: LoanApplicationScreen },
  { name: MFI_ROUTES.CENTERS, component: CentersScreen },
  { name: MFI_ROUTES.CENTER_FORM, component: CenterFormScreen },
  { name: MFI_ROUTES.CENTER_DETAIL, component: CenterDetailScreen },
  { name: MFI_ROUTES.GROUP, component: GroupScreen },
  { name: MFI_ROUTES.CREATE_GROUP, component: CreateGroupScreen },
  { name: MFI_ROUTES.GROUP_PLEDGE, component: GroupPledgeScreen },
  { name: MFI_ROUTES.CGT_SESSION, component: CgtSessionScreen },
  { name: MFI_ROUTES.GRT_REQUEST, component: GrtRequestScreen },
  { name: MFI_ROUTES.GRT_REQUESTS, component: GrtRequestsScreen },
  { name: MFI_ROUTES.GRT_CONDUCT, component: GrtConductScreen },
  { name: MFI_ROUTES.INCOME_ASSESSMENT, component: IncomeAssessmentScreen },
  { name: MFI_ROUTES.KFS, component: KfsScreen },
  { name: MFI_ROUTES.APPLICATION_STATUS, component: ApplicationStatusScreen },
  { name: MFI_ROUTES.CREDIT_REVIEW, component: CreditReviewScreen },
  { name: MFI_ROUTES.CREDIT_DECISION, component: CreditDecisionScreen },
  { name: MFI_ROUTES.PRE_DISBURSEMENT, component: PreDisbursementScreen },
  { name: MFI_ROUTES.REVISED_KFS, component: RevisedKfsScreen },
  { name: MFI_ROUTES.MANDATE, component: MandateScreen },
  { name: MFI_ROUTES.ESIGN, component: EsignScreen },
  { name: MFI_ROUTES.CENTRE_DECLARATION, component: CentreDeclarationScreen },
  { name: MFI_ROUTES.DISBURSEMENT, component: DisbursementScreen },
  { name: MFI_ROUTES.COLLECT, component: CollectScreen },
  { name: MFI_ROUTES.CENTER_MEETING, component: CenterMeetingScreen },
  { name: MFI_ROUTES.RECEIPT, component: ReceiptScreen },
  { name: MFI_ROUTES.CLOSE_MEETING, component: CloseMeetingScreen },
  { name: MFI_ROUTES.OVERDUE, component: OverdueScreen },
  { name: MFI_ROUTES.LOAN_ACCOUNT, component: LoanAccountScreen },
  { name: MFI_ROUTES.REPEAT_LOAN, component: RepeatLoanScreen },
  { name: MFI_ROUTES.PAYOUTS, component: PayoutsScreen },
  { name: MFI_ROUTES.CASH, component: CashScreen },
  { name: MFI_ROUTES.MY_RECEIPTS, component: MyReceiptsScreen },
];

/** Full-screen forms with an X close button: they rise from the bottom instead of sliding in. */
export const MFI_MODAL_ROUTES: string[] = [MFI_ROUTES.NEW_CUSTOMER, MFI_ROUTES.CENTER_FORM, MFI_ROUTES.CREATE_GROUP];
