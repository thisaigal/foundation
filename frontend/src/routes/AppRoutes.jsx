import React from 'react';
import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/rbac';
import { supabaseDataService } from '../services/supabaseDataService';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import ProtectedRoute from './ProtectedRoute';

import Home from '../pages/home/Home';
import { OurStory, VisionMission, OurValues, Leadership, Governance } from '../pages/about/AboutPages';
import ProgrammeList from '../pages/programmes/ProgrammeList';
import ProgrammeDetails from '../pages/programmes/ProgrammeDetails';
import InstitutionList from '../pages/institutions/InstitutionList';
import InstitutionDetails from '../pages/institutions/InstitutionDetails';
import { ImpactOverview, SuccessStories, AnnualReports } from '../pages/impact/ImpactPages';
import CampaignList from '../pages/campaigns/CampaignList';
import CampaignDetails from '../pages/campaigns/CampaignDetails';
import { Volunteer, Careers, Partnerships } from '../pages/involvement/InvolvementPages';
import { Donate, DonationSuccess, DonationFailure } from '../pages/donations/DonationPages';
import { NewsList, NewsDetails } from '../pages/news/NewsPages';
import { Gallery, Videos } from '../pages/media/MediaPages';
import { Contact, FAQ, PolicyPage } from '../pages/contact/ContactPages';
import { HelpRequests, HelpRequestDetails, RequestAssistance, TrackAssistanceRequest, Activities } from '../pages/help/HelpPages';
import {
  LoginPage,
  DonorRegisterPage,
  ApplicantRegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage
} from '../pages/auth/AuthPages';
import DonorDashboard from '../pages/donor/DonorDashboard';
import ApplicantDashboard from '../pages/applicant/ApplicantDashboard';

import AdminLayout from '../admin/layout/AdminLayout';
import AdminLogin from '../admin/pages/AdminLogin';
import InitialAdminSetup from '../admin/pages/InitialAdminSetup';
import Dashboard from '../admin/pages/Dashboard';
import AdminContent from '../admin/pages/AdminContent';
import AdminReports from '../admin/pages/AdminReports';
import { AdminUserManagement, AdminAuditLogs } from '../admin/pages/AdminUsersAndLogs';
import {
  AdminProgrammes,
  AdminInstitutions,
  AdminCampaigns,
  AdminDonations,
  AdminVolunteers,
  AdminNews,
  AdminGallery,
  AdminImpactContent,
  AdminSimpleSection,
  AdminHelpRequests,
  AdminAssistanceRequests
} from '../admin/pages/AdminModules';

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
  const shellClass = location.pathname === '/' ? 'public-shell home-shell' : 'public-shell inner-shell';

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
  const { partnerships, setPartnerships, enquiries, setEnquiries, subscribers, setSubscribers, stories, setStories, contributions } = useAuth();
  const donorRecords = [
    ...new Map(
      contributions.map((item) => [
        item.email,
        {
          id: item.email,
          name: item.anonymousPublic ? 'Anonymous Supporter' : item.donorName,
          email: item.anonymousPublic ? 'Hidden (Anonymous Public)' : item.email,
          contributions: contributions.filter((entry) => entry.email === item.email).length
        }
      ])
    ).values()
  ];

  return (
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
        <Route path="/privacy-policy" element={<PolicyPage title="Privacy Policy" />} />
        <Route path="/terms" element={<PolicyPage title="Terms & Conditions" />} />
        <Route path="/donation-policy" element={<PolicyPage title="Donation & Refund Policy" />} />
        <Route path="/child-safeguarding" element={<PolicyPage title="Child Safeguarding Policy" />} />
        <Route path="/accessibility" element={<PolicyPage title="Accessibility Statement" />} />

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
      <Route path="/admin/initial-setup" element={<InitialAdminSetup />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} loginPath="/admin/login">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="content" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminContent /></ProtectedRoute>} />
        <Route path="help-requests" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="HELP_REQUESTS"><AdminHelpRequests /></ProtectedRoute>} />
        <Route path="assistance-requests" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="ASSISTANCE_INTAKE"><AdminAssistanceRequests /></ProtectedRoute>} />
        <Route path="contributors" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="SUPPORTERS"><AdminSimpleSection title="Supporter Management" description="Review supporter contact information and the requests they offered to help." items={donorRecords} /></ProtectedRoute>} />
        <Route path="contributions" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTRIBUTIONS"><AdminSimpleSection title="Contribution Management" description="Track support offers separately from completed donations until the trust verifies them." items={contributions} /></ProtectedRoute>} />
        <Route path="about" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminSimpleSection title="About Content Management" description="Manage organisation story, vision, mission, and leadership records." /></ProtectedRoute>} />
        <Route path="programmes" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="PROGRAMMES"><AdminProgrammes /></ProtectedRoute>} />
        <Route path="institutions" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="INSTITUTIONS"><AdminInstitutions /></ProtectedRoute>} />
        <Route path="campaigns" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CAMPAIGNS"><AdminCampaigns /></ProtectedRoute>} />
        <Route path="donations" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="DONATIONS"><AdminDonations /></ProtectedRoute>} />
        <Route path="volunteers" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="VOLUNTEERS"><AdminVolunteers /></ProtectedRoute>} />
        <Route path="partnerships" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="PARTNERSHIPS"><AdminSimpleSection title="CSR Partnership Management" description="Review and manage corporate & institutional partnership enquiries." items={partnerships} onDelete={async (id) => { await supabaseDataService.deletePartnership(id); setPartnerships((items) => items.filter((item) => String(item.id) !== String(id))); }} /></ProtectedRoute>} />
        <Route path="news" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminNews /></ProtectedRoute>} />
        <Route path="gallery" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminGallery /></ProtectedRoute>} />
        <Route path="impact" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminImpactContent /></ProtectedRoute>} />
        <Route path="enquiries" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="ENQUIRIES"><AdminSimpleSection title="Contact Enquiries" description="View and manage contact messages submitted from the public website." items={enquiries} onDelete={async (id) => { await supabaseDataService.deleteContactMessage(id); setEnquiries((items) => items.filter((item) => String(item.id) !== String(id))); }} /></ProtectedRoute>} />
        <Route path="testimonials" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="CONTENT"><AdminSimpleSection title="Testimonials & Stories" description="Manage published community testimonials and stories." items={stories} onDelete={async (id) => { await supabaseDataService.deleteSuccessStory(id); setStories((items) => items.filter((item) => String(item.id) !== String(id))); }} /></ProtectedRoute>} />
        <Route path="subscribers" element={<ProtectedRoute allowedRoles={ADMIN_CONSOLE_ROLES} requiredPermission="ENQUIRIES"><AdminSimpleSection title="Newsletter Subscribers" description="Manage active newsletter email subscribers." items={subscribers} onDelete={async (id) => { await supabaseDataService.deleteSubscriber(id); setSubscribers((items) => items.filter((item) => String(item.id) !== String(id))); }} /></ProtectedRoute>} />
        <Route path="users" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="USER_MANAGEMENT"><AdminUserManagement /></ProtectedRoute>} />
        <Route path="audit-logs" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="AUDIT_LOGS"><AdminAuditLogs /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="REPORTS"><AdminReports /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN]} requiredPermission="SETTINGS"><AdminSimpleSection title="Platform Settings" description="Configure payment gateway keys, SMTP notifications, and site metadata via backend environment variables." /></ProtectedRoute>} />
      </Route>
    </Routes>
  );
}
