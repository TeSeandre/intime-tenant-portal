import { Component, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import HouseSpinner from './components/shared/HouseSpinner'

// Tenant pages
const TenantDashboard = lazy(() => import('./components/tenant/Dashboard'))
const LeaseRenewal = lazy(() => import('./components/tenant/LeaseRenewal'))
const RenewalAdmin = lazy(() => import('./components/admin/RenewalAdmin'))
const PaymentPanel = lazy(() => import('./components/tenant/PaymentPanel'))
const PaymentHistory = lazy(() => import('./components/tenant/PaymentHistory'))
const LeaseViewer = lazy(() => import('./components/tenant/LeaseViewer'))
const MaintenanceForm = lazy(() => import('./components/tenant/MaintenanceForm'))
const Inbox = lazy(() => import('./components/tenant/Inbox'))
const Profile = lazy(() => import('./components/tenant/Profile'))
const ReviewForm = lazy(() => import('./components/tenant/ReviewForm'))

// Admin pages
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'))
const TenantDetail = lazy(() => import('./components/admin/TenantDetail'))
const PaymentConfirm = lazy(() => import('./components/admin/PaymentConfirm'))
const AnnouncementBoard = lazy(() => import('./components/admin/AnnouncementBoard'))
const MaintenanceQueue = lazy(() => import('./components/admin/MaintenanceQueue'))
const TenantList = lazy(() => import('./components/admin/TenantList'))

// Auth + shared
import LoginPage from './components/shared/LoginPage'
const UIShowcase = lazy(() => import('./components/UIShowcase'))
const HouseLoading = lazy(() => import('./components/HouseLoading'))
const LandingPage = lazy(() => import('./components/LandingPage'))
const AboutContactPage = lazy(() => import('./components/AboutContactPage'))
const PropertiesPage = lazy(() => import('./components/PropertiesPage'))
const PrivacyPage = lazy(() => import('./components/PrivacyPage'))
const TermsPage = lazy(() => import('./components/TermsPage'))

function SessionUnavailable() {
  const { retryProfile, signOut } = useAuth()
  return <main className="portal-recovery"><div role="alert"><h1>We couldn't load your account</h1><p>Your connection or account profile may be temporarily unavailable. Try again, or sign out and contact your property manager.</p><button onClick={retryProfile}>Try again</button><button onClick={() => signOut().catch(() => window.location.reload())}>Sign out</button></div></main>
}

function RequireTenant({ children }) {
  const location = useLocation()
  const { loading, session, profile, profileError } = useAuth()
  if (loading) return <HouseSpinner />
  if (!session) return <Navigate to='/login' replace state={{ renewal: location.pathname === '/tenant/lease-renewal' }} />
  if (profileError || !profile) return <SessionUnavailable />
  if (profile.role !== 'tenant') return <Navigate to='/admin/dashboard' replace />
  return children
}

function RequireAdmin({ children }) {
  const { loading, session, profile, profileError } = useAuth()
  if (loading) return <HouseSpinner />
  if (!session) return <Navigate to='/login' replace />
  if (profileError || !profile) return <SessionUnavailable />
  if (profile.role !== 'admin') return <Navigate to='/tenant/dashboard' replace />
  return children
}

function RootRedirect() {
  return <LandingPage />
}

class PageBoundary extends Component {
  state = {failed:false}
  static getDerivedStateFromError() { return {failed:true} }
  render() {
    if (this.state.failed) return <main className="portal-recovery" role="alert">
      <h1>This page could not load</h1>
      <p>Check your connection and reload. If you just submitted a payment, check your history before trying again.</p>
      <button onClick={()=>window.location.reload()}>Reload page</button>
    </main>
    return this.props.children
  }
}

export default function App() {
  return (
    <BrowserRouter>
      <PageBoundary><Suspense fallback={<HouseSpinner />}><Routes>
        <Route path='/' element={<RootRedirect />} />
        <Route path='/login' element={<LoginPage />} />
        <Route path='/reset-password' element={<LoginPage />} />

        {/* Tenant routes */}
        <Route path='/tenant/dashboard' element={<RequireTenant><TenantDashboard /></RequireTenant>} />
        <Route path='/tenant/payments' element={<RequireTenant><PaymentPanel /></RequireTenant>} />
        <Route path='/tenant/payment-history' element={<RequireTenant><PaymentHistory /></RequireTenant>} />
        <Route path='/tenant/lease' element={<RequireTenant><LeaseViewer /></RequireTenant>} />
        <Route path='/tenant/maintenance' element={<RequireTenant><MaintenanceForm /></RequireTenant>} />
        <Route path='/tenant/inbox' element={<RequireTenant><Inbox /></RequireTenant>} />
        <Route path='/tenant/profile' element={<RequireTenant><Profile /></RequireTenant>} />
        <Route path='/tenant/review' element={<RequireTenant><ReviewForm /></RequireTenant>} />

        <Route path='/tenant/lease-renewal' element={<RequireTenant><LeaseRenewal /></RequireTenant>} />

        {/* Admin routes */}
        <Route path='/admin/renewals' element={<RequireAdmin><RenewalAdmin /></RequireAdmin>} />
        <Route path='/admin/dashboard' element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
        <Route path='/admin/tenants' element={<RequireAdmin><TenantList /></RequireAdmin>} />
        <Route path='/admin/tenants/:tenantId' element={<RequireAdmin><TenantDetail /></RequireAdmin>} />
        <Route path='/admin/payments' element={<RequireAdmin><PaymentConfirm /></RequireAdmin>} />
        <Route path='/admin/announcements' element={<RequireAdmin><AnnouncementBoard /></RequireAdmin>} />
        <Route path='/admin/maintenance' element={<RequireAdmin><MaintenanceQueue /></RequireAdmin>} />

        {/* Public landing */}
        <Route path='/home' element={<LandingPage />} />
        <Route path='/about' element={<AboutContactPage />} />
        <Route path='/properties' element={<PropertiesPage />} />
        <Route path='/privacy' element={<PrivacyPage />} />
        <Route path='/terms' element={<TermsPage />} />

        {/* Design previews — dev only */}
        {import.meta.env.VITE_APP_ENV === 'development' && <>
          <Route path='/showcase' element={<UIShowcase />} />
          <Route path='/loading' element={<HouseLoading />} />
        </>}

        <Route path='*' element={<Navigate to='/' replace />} />
      </Routes></Suspense></PageBoundary>
    </BrowserRouter>
  )
}
