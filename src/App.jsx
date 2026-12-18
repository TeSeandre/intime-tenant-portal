import LeaseRenewal from './components/tenant/LeaseRenewal'
import RenewalAdmin from './components/admin/RenewalAdmin'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import HouseSpinner from './components/shared/HouseSpinner'

// Tenant pages
import TenantDashboard from './components/tenant/Dashboard'
import PaymentPanel from './components/tenant/PaymentPanel'
import PaymentHistory from './components/tenant/PaymentHistory'
import LeaseViewer from './components/tenant/LeaseViewer'
import MaintenanceForm from './components/tenant/MaintenanceForm'
import Inbox from './components/tenant/Inbox'
import Profile from './components/tenant/Profile'
import ReviewForm from './components/tenant/ReviewForm'

// Admin pages
import AdminDashboard from './components/admin/AdminDashboard'
import TenantDetail from './components/admin/TenantDetail'
import PaymentConfirm from './components/admin/PaymentConfirm'
import AnnouncementBoard from './components/admin/AnnouncementBoard'
import MaintenanceQueue from './components/admin/MaintenanceQueue'
import TenantList from './components/admin/TenantList'
import Inquiries from './components/admin/Inquiries'

// Auth + shared
import LoginPage from './components/shared/LoginPage'
import UIShowcase from './components/UIShowcase'
import HouseLoading from './components/HouseLoading'
import SiteLayout from './site/SiteLayout'
import HomePage from './site/HomePage'
import AboutPage from './site/AboutPage'
import ContactPage from './site/ContactPage'
import ResidentsPage from './site/ResidentsPage'
import PrivacyPage from './components/PrivacyPage'
import TermsPage from './components/TermsPage'

function RequireTenant({ children }) {
  const { loading, session, profile, profileError } = useAuth()
  if (loading) return <HouseSpinner />
  if (!session) return <Navigate to='/login' replace />
  if (profileError || !profile) return <Navigate to='/login' replace />
  if (profile.role !== 'tenant') return <Navigate to='/admin/dashboard' replace />
  return children
}

function RequireAdmin({ children }) {
  const { loading, session, profile, profileError } = useAuth()
  if (loading) return <HouseSpinner />
  if (!session) return <Navigate to='/login' replace />
  if (profileError || !profile) return <Navigate to='/login' replace />
  if (profile.role !== 'admin') return <Navigate to='/tenant/dashboard' replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public site */}
        <Route element={<SiteLayout />}>
          <Route path='/' element={<HomePage />} />
          <Route path='/home' element={<HomePage />} />
          <Route path='/about' element={<AboutPage />} />
          <Route path='/contact' element={<ContactPage />} />
          <Route path='/residents' element={<ResidentsPage />} />
        </Route>
        {/* No listings on the site: old links to the listings page go to the inquiry form. */}
        <Route path='/properties' element={<Navigate to='/contact' replace />} />
        <Route path='/login' element={<LoginPage />} />
        <Route path='/reset-password' element={<LoginPage />} />

        {/* Tenant routes */}
        <Route path='/tenant/dashboard' element={<RequireTenant><TenantDashboard /></RequireTenant>} />
        <Route path='/tenant/payments' element={<RequireTenant><PaymentPanel /></RequireTenant>} />
        <Route path='/tenant/payment-history' element={<RequireTenant><PaymentHistory /></RequireTenant>} />
        <Route path='/tenant/lease' element={<RequireTenant><LeaseViewer /></RequireTenant>} />
        <Route path='/tenant/lease-renewal' element={<RequireTenant><LeaseRenewal /></RequireTenant>} />
        <Route path='/tenant/maintenance' element={<RequireTenant><MaintenanceForm /></RequireTenant>} />
        <Route path='/tenant/inbox' element={<RequireTenant><Inbox /></RequireTenant>} />
        <Route path='/tenant/profile' element={<RequireTenant><Profile /></RequireTenant>} />
        <Route path='/tenant/review' element={<RequireTenant><ReviewForm /></RequireTenant>} />

        {/* Admin routes */}
        <Route path='/admin/dashboard' element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
        <Route path='/admin/tenants' element={<RequireAdmin><TenantList /></RequireAdmin>} />
        <Route path='/admin/tenants/:tenantId' element={<RequireAdmin><TenantDetail /></RequireAdmin>} />
        <Route path='/admin/payments' element={<RequireAdmin><PaymentConfirm /></RequireAdmin>} />
        <Route path='/admin/announcements' element={<RequireAdmin><AnnouncementBoard /></RequireAdmin>} />
        <Route path='/admin/maintenance' element={<RequireAdmin><MaintenanceQueue /></RequireAdmin>} />
        <Route path='/admin/inquiries' element={<RequireAdmin><Inquiries /></RequireAdmin>} />
        <Route path='/admin/renewals' element={<RequireAdmin><RenewalAdmin /></RequireAdmin>} />

        {/* Public landing */}
        <Route path='/privacy' element={<PrivacyPage />} />
        <Route path='/terms' element={<TermsPage />} />

        {/* Design previews — dev only */}
        {import.meta.env.VITE_APP_ENV === 'development' && <>
          <Route path='/showcase' element={<UIShowcase />} />
          <Route path='/loading' element={<HouseLoading />} />
        </>}

        <Route path='*' element={<Navigate to='/' replace />} />
      </Routes>
    </BrowserRouter>
  )
}
