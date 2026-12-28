import React from 'react';
import { MFI_ROUTES } from '../utils/const';
import HomeScreen from '../screens/Microfinance/Shell/Home';
import SyncQueueScreen from '../screens/Microfinance/Shell/SyncQueue';
import WorklistScreen from '../screens/Microfinance/Shell/Worklist';
import CustomersScreen from '../screens/Microfinance/Shell/Customers';
import MoreScreen from '../screens/Microfinance/Shell/More';
import ProfileScreen from '../screens/Microfinance/Shell/Profile';
import NoProductScreen from '../screens/Microfinance/Shell/NoProduct';
import JourneyGuideScreen from '../screens/Microfinance/Shell/JourneyGuide';
import NotificationsScreen from '../screens/Microfinance/Shell/Notifications';
import HelpScreen from '../screens/Microfinance/Shell/Help';
import MyProfileScreen from '../screens/Microfinance/Shell/MyProfile';
import NewCustomerScreen from '../screens/Microfinance/Onboarding/NewCustomer';
import CustomerOnboardingScreen from '../screens/Microfinance/Onboarding/CustomerOnboarding';
import ConsentScreen from '../screens/Microfinance/Onboarding/Consent';
import AadhaarKycScreen from '../screens/Microfinance/Onboarding/AadhaarKyc';
import FaceMatchScreen from '../screens/Microfinance/Onboarding/FaceMatch';
import PersonalDetailsScreen from '../screens/Microfinance/Onboarding/PersonalDetails';
import AddressScreen from '../screens/Microfinance/Onboarding/Address';
import OtherKycScreen from '../screens/Microfinance/Onboarding/OtherKyc';
import CreditCheckScreen from '../screens/Microfinance/Onboarding/CreditCheck';
import ApplicationHubScreen from '../screens/Microfinance/Application/ApplicationHub';
import LoanApplicationScreen from '../screens/Microfinance/Application/LoanApplication';
import AddCoApplicantScreen from '../screens/Microfinance/Application/AddCoApplicant';
import CentersScreen from '../screens/Microfinance/Center/Centers';
import CenterFormScreen from '../screens/Microfinance/Center/CenterForm';
import CenterDetailScreen from '../screens/Microfinance/Center/CenterDetail';
import GroupScreen from '../screens/Microfinance/Group/Group';
import CreateGroupScreen from '../screens/Microfinance/Group/CreateGroup';
import GroupPledgeScreen from '../screens/Microfinance/Group/GroupPledge';
import CgtSessionScreen from '../screens/Microfinance/Group/CgtSession';
import GrtRequestScreen from '../screens/Microfinance/Group/GrtRequest';
import GrtRequestsScreen from '../screens/Microfinance/Group/GrtRequests';
import GrtConductScreen from '../screens/Microfinance/Group/GrtConduct';
import IncomeAssessmentScreen from '../screens/Microfinance/Income/IncomeAssessment';
import KfsScreen from '../screens/Microfinance/Confirmation/Kfs';
import ApplicationStatusScreen from '../screens/Microfinance/Credit/ApplicationStatus';
import CreditReviewScreen from '../screens/Microfinance/Credit/CreditReview';
import CreditDecisionScreen from '../screens/Microfinance/Credit/CreditDecision';
import PreDisbursementScreen from '../screens/Microfinance/PreDisbursement/PreDisbursement';
import RevisedKfsScreen from '../screens/Microfinance/PreDisbursement/RevisedKfs';
import MandateScreen from '../screens/Microfinance/PreDisbursement/Mandate';
import EsignScreen from '../screens/Microfinance/PreDisbursement/Esign';
import CoApplicantScreen from '../screens/Microfinance/PreDisbursement/CoApplicant';
import PayoutsScreen from '../screens/Microfinance/Disbursement/Payouts';
import CashScreen from '../screens/Microfinance/Repayment/Cash';
import MyReceiptsScreen from '../screens/Microfinance/Repayment/MyReceipts';
import CentreDeclarationScreen from '../screens/Microfinance/PreDisbursement/CentreDeclaration';
import DisbursementScreen from '../screens/Microfinance/Disbursement/Disbursement';
import CollectScreen from '../screens/Microfinance/Repayment/Collect';
import CenterMeetingScreen from '../screens/Microfinance/Repayment/CenterMeeting';
import ReceiptScreen from '../screens/Microfinance/Repayment/Receipt';
import CloseMeetingScreen from '../screens/Microfinance/Repayment/CloseMeeting';
import OverdueScreen from '../screens/Microfinance/Repayment/Overdue';
import LoanAccountScreen from '../screens/Microfinance/Repayment/LoanAccount';
import RepeatLoanScreen from '../screens/Microfinance/Repayment/RepeatLoan';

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
  { name: MFI_ROUTES.ADD_CO_APPLICANT, component: AddCoApplicantScreen },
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
  { name: MFI_ROUTES.CO_APPLICANT, component: CoApplicantScreen },
  { name: MFI_ROUTES.PAYOUTS, component: PayoutsScreen },
  { name: MFI_ROUTES.CASH, component: CashScreen },
  { name: MFI_ROUTES.MY_RECEIPTS, component: MyReceiptsScreen },
];

/** Full-screen forms with an X close button: they rise from the bottom instead of sliding in. */
export const MFI_MODAL_ROUTES: string[] = [MFI_ROUTES.NEW_CUSTOMER, MFI_ROUTES.ADD_CO_APPLICANT, MFI_ROUTES.CENTER_FORM, MFI_ROUTES.CREATE_GROUP];
