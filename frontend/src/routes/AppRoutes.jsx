import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ROLES } from '../utils/rbac';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import ProtectedRoute from './ProtectedRoute';

import Home from '../pages/home/Home';

const lazyNamed = (loader, exportName) => lazy(() => loader().then((mod) => ({ default: mod[exportName] })));

const AboutPagesModule = () => import('../pages/about/AboutPages');
const OurStory = lazyNamed(AboutPagesModule, 'OurStory');
const VisionMission = lazyNamed(AboutPagesModule, 'VisionMission');
const OurValues = lazyNamed(AboutPagesModule, 'OurValues');
const Leadership = lazyNamed(AboutPagesModule, 'Leadership');
const Governance = lazyNamed(AboutPagesModule, 'Governance');

const ProgrammeList = lazy(() => import('../pages/programmes/ProgrammeList'));
const ProgrammeDetails = lazy(() => import('../pages/programmes/ProgrammeDetails'));
const InstitutionList = lazy(() => import('../pages/institutions/InstitutionList'));
const InstitutionDetails = lazy(() => import('../pages/institutions/InstitutionDetails'));

const ImpactPagesModule = () => import('../pages/impact/ImpactPages');
const ImpactOverview = lazyNamed(ImpactPagesModule, 'ImpactOverview');
const SuccessStories = lazyNamed(ImpactPagesModule, 'SuccessStories');
const AnnualReports = lazyNamed(ImpactPagesModule, 'AnnualReports');

const CampaignList = lazy(() => import('../pages/campaigns/CampaignList'));
const CampaignDetails = lazy(() => import('../pages/campaigns/CampaignDetails'));

const InvolvementPagesModule = () => import('../pages/involvement/InvolvementPages');
const Volunteer = lazyNamed(InvolvementPagesModule, 'Volunteer');
const Careers = lazyNamed(InvolvementPagesModule, 'Careers');
const Partnerships = lazyNamed(InvolvementPagesModule, 'Partnerships');

const DonationPagesModule = () => import('../pages/donations/DonationPages');
const Donate = lazyNamed(DonationPagesModule, 'Donate');
const DonationSuccess = lazyNamed(DonationPagesModule, 'DonationSuccess');
const DonationFailure = lazyNamed(DonationPagesModule, 'DonationFailure');

const NewsPagesModule = () => import('../pages/news/NewsPages');
const NewsList = lazyNamed(NewsPagesModule, 'NewsList');
const NewsDetails = lazyNamed(NewsPagesModule, 'NewsDetails');

const MediaPagesModule = () => import('../pages/media/MediaPages');
const Gallery = lazyNamed(MediaPagesModule, 'Gallery');
const Videos = lazyNamed(MediaPagesModule, 'Videos');

const ContactPagesModule = () => import('../pages/contact/ContactPages');
const Contact = lazyNamed(ContactPagesModule, 'Contact');
const FAQ = lazyNamed(ContactPagesModule, 'FAQ');
const PolicyPage = lazyNamed(ContactPagesModule, 'PolicyPage');

const HelpPagesModule = () => import('../pages/help/HelpPages');
const HelpRequests = lazyNamed(HelpPagesModule, 'HelpRequests');
const HelpRequestDetails = lazyNamed(HelpPagesModule, 'HelpRequestDetails');
const RequestAssistance = lazyNamed(HelpPagesModule, 'RequestAssistance');
const TrackAssistanceRequest = lazyNamed(HelpPagesModule, 'TrackAssistanceRequest');
const Activities = lazyNamed(HelpPagesModule, 'Activities');

const AuthPagesModule = () => import('../pages/auth/AuthPages');
const LoginPage = lazyNamed(AuthPagesModule, 'LoginPage');
const DonorRegisterPage = lazyNamed(AuthPagesModule, 'DonorRegisterPage');
const ApplicantRegisterPage = lazyNamed(AuthPagesModule, 'ApplicantRegisterPage');
const ForgotPasswordPage = lazyNamed(AuthPagesModule, 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(AuthPagesModule, 'ResetPasswordPage');

const DonorDashboard = lazy(() => import('../pages/donor/DonorDashboard'));
const ApplicantDashboard = lazy(() => import('../pages/applicant/ApplicantDashboard'));

const AdminLayout = lazy(() => import('../admin/layout/AdminLayout'));
const AdminLogin = lazy(() => import('../admin/pages/AdminLogin'));
const Dashboard = lazy(() => import('../admin/pages/Dashboard'));
const AdminContent = lazy(() => import('../admin/pages/AdminContent'));
const AdminReports = lazy(() => import('../admin/pages/AdminReports'));
const AdminStorage = lazy(() => import('../admin/pages/AdminStorage'));

const AdminUsersAndLogsModule = () => import('../admin/pages/AdminUsersAndLogs');
const AdminUserManagement = lazyNamed(AdminUsersAndLogsModule, 'AdminUserManagement');
const AdminAuditLogs = lazyNamed(AdminUsersAndLogsModule, 'AdminAuditLogs');

const AdminModulesModule = () => import('../admin/pages/AdminModules');
const AdminProgrammes = lazyNamed(AdminModulesModule, 'AdminProgrammes');
const AdminInstitutions = lazyNamed(AdminModulesModule, 'AdminInstitutions');
const AdminCampaigns = lazyNamed(AdminModulesModule, 'AdminCampaigns');
const AdminDonations = lazyNamed(AdminModulesModule, 'AdminDonations');
const AdminVolunteers = lazyNamed(AdminModulesModule, 'AdminVolunteers');
const AdminNews = lazyNamed(AdminModulesModule, 'AdminNews');
const AdminActivities = lazyNamed(AdminModulesModule, 'AdminActivities');
const AdminGallery = lazyNamed(AdminModulesModule, 'AdminGallery');
const AdminImpactContent = lazyNamed(AdminModulesModule, 'AdminImpactContent');
const AdminUrgentDonations = lazyNamed(AdminModulesModule, 'AdminUrgentDonations');
const AdminHelpRequests = lazyNamed(AdminModulesModule, 'AdminHelpRequests');
const AdminAssistanceRequests = lazyNamed(AdminModulesModule, 'AdminAssistanceRequests');
const AdminPartnerships = lazyNamed(AdminModulesModule, 'AdminPartnerships');
const AdminEnquiries = lazyNamed(AdminModulesModule, 'AdminEnquiries');
const AdminSubscribers = lazyNamed(AdminModulesModule, 'AdminSubscribers');
const AdminContributions = lazyNamed(AdminModulesModule, 'AdminContributions');

function PageFallback() {
  return (
    <div className="container py-5 text-center" role="status" aria-live="polite">
      <div className="spinner-border text-ngo-primary" aria-hidden="true" />
      <p className="small text-muted mt-2 mb-0">Loading page...</p>
    </div>
  );
}

const ADMIN_CONSOLE_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.TRUST_STAFF,
  'CONTENT_ADMIN',
  'DONATION_MANAGER',
  'VOLUNTEER_MANAGER',
  'PARTNERSHIP_MANAGER'
];

function PublicLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const shellClass = location.pathname === '/' ? 'public-shell home-shell' : 'public-shell inner-shell';

  useEffect(() => {
    const hash = String(location.hash || '');
    const search = String(location.search || '');
    const isSignupRedirect = hash.includes('type=signup') || search.includes('type=signup') || search.includes('confirmed=1');
    if (isSignupRedirect && location.pathname !== '/login') {
      navigate('/login?confirmed=1', { replace: true });
    }
  }, [location.pathname, location.hash, location.search, navigate]);

  return (
    <div className={shellClass}>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about/story" element={<OurStory />} />
        <Route path="/about/vision-mission" element={<VisionMission />} />
        <Route path="/about/values" element={<OurValues />} />
        <Route path="/about/leadership" element={<Leadership />} />
        <Route path="/about/governance" element={<Governance />} />

        <Route path="/programmes" element={<ProgrammeList />} />
        <Route path="/programmes/:slug" element={<ProgrammeDetails />} />

        <Route path="/institutions" element={<InstitutionList />} />
        <Route path="/institutions/:slug" element={<InstitutionDetails />} />

        <Route path="/impact" element={<ImpactOverview />} />
        <Route path="/impact/stories" element={<SuccessStories />} />
        <Route path="/impact/reports" element={<AnnualReports />} />

        <Route path="/campaigns" element={<CampaignList />} />
        <Route path="/campaigns/:slug" element={<CampaignDetails />} />

        <Route path="/help-requests" element={<HelpRequests />} />
        <Route path="/help-requests/:id" element={<HelpRequestDetails />} />
        <Route path="/request-assistance" element={<RequestAssistance />} />
        <Route path="/track-request" element={<TrackAssistanceRequest />} />
        <Route path="/activities" element={<Activities />} />
        <Route path="/success-stories" element={<SuccessStories />} />

        <Route path="/get-involved/volunteer" element={<Volunteer />} />
        <Route path="/get-involved/partnerships" element={<Partnerships />} />
        <Route path="/get-involved/careers" element={<Careers />} />

        <Route path="/donate" element={<Donate />} />
        <Route path="/donate/success" element={<DonationSuccess />} />
        <Route path="/donate/failure" element={<DonationFailure />} />

        <Route path="/news" element={<NewsList />} />
        <Route path="/news/:slug" element={<NewsDetails />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/videos" element={<Videos />} />

        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/privacy-policy" element={<PolicyPage title="Privacy Policy" policyKey="privacy-policy" />} />
        <Route path="/terms" element={<PolicyPage title="Terms & Conditions" policyKey="terms" />} />
        <Route path="/donation-policy" element={<PolicyPage title="Donation & Refund Policy" policyKey="donation-policy" />} />
        <Route path="/child-safeguarding" element={<PolicyPage title="Child Safeguarding Policy" policyKey="child-safeguarding" />} />
        <Route path="/accessibility" element={<PolicyPage title="Accessibility Statement" policyKey="accessibility" />} />

        {/* Authentication Pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<DonorRegisterPage />} />
        <Route path="/register/donor" element={<DonorRegisterPage />} />
        <Route path="/register/applicant" element={<ApplicantRegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

        {/* Authenticated Donor & Applicant Dashboards */}
        <Route
          path="/donor/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.DONOR]} loginPath="/login">
              <DonorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/applicant/dashboard"
          element={
            <ProtectedRoute allowedRoles={[ROLES.ASSISTANCE_APPLICANT]} loginPath="/login">
              <ApplicantDashboard />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="/admin/login" element={<AdminLogin />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} loginPath="/admin/login">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="content" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminContent initialTab="posters" /></ProtectedRoute>} />
        <Route path="vision-mission" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminContent initialTab="vision" /></ProtectedRoute>} />
        <Route path="partners-network" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminContent initialTab="partners" /></ProtectedRoute>} />
        <Route path="annual-reports" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminContent initialTab="annual_reports" /></ProtectedRoute>} />
        <Route path="policies" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminContent initialTab="policies" /></ProtectedRoute>} />
        <Route path="urgent-donations" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="HELP_REQUESTS"><AdminUrgentDonations /></ProtectedRoute>} />
        <Route path="help-requests" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="HELP_REQUESTS"><AdminHelpRequests /></ProtectedRoute>} />
        <Route path="assistance-requests" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="ASSISTANCE_INTAKE"><AdminAssistanceRequests /></ProtectedRoute>} />
        <Route path="contributions" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTRIBUTIONS"><AdminContributions /></ProtectedRoute>} />
        <Route path="programmes" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="PROGRAMMES"><AdminProgrammes /></ProtectedRoute>} />
        <Route path="institutions" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="INSTITUTIONS"><AdminInstitutions /></ProtectedRoute>} />
        <Route path="campaigns" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CAMPAIGNS"><AdminCampaigns /></ProtectedRoute>} />
        <Route path="donations" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="DONATIONS"><AdminDonations /></ProtectedRoute>} />
        <Route path="volunteers" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="VOLUNTEERS"><AdminVolunteers /></ProtectedRoute>} />
        <Route path="partnerships" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="PARTNERSHIPS"><AdminPartnerships /></ProtectedRoute>} />
        <Route path="news" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminNews /></ProtectedRoute>} />
        <Route path="activities" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminActivities /></ProtectedRoute>} />
        <Route path="gallery" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminGallery /></ProtectedRoute>} />
        <Route path="impact" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminImpactContent /></ProtectedRoute>} />
        <Route path="enquiries" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="ENQUIRIES"><AdminEnquiries /></ProtectedRoute>} />
        <Route path="subscribers" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="ENQUIRIES"><AdminSubscribers /></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="USER_MANAGEMENT"><AdminUserManagement /></ProtectedRoute>} />
        <Route path="audit-logs" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="AUDIT_LOGS"><AdminAuditLogs /></ProtectedRoute>} />
        <Route path="storage" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="REPORTS"><AdminStorage /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="REPORTS"><AdminReports /></ProtectedRoute>} />
      </Route>
    </Routes>
    </Suspense>
  );
}
