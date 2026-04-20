import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/hooks/useAuth'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import LoginPage from '@/pages/auth/LoginPage'
import SuperAdminLayout from '@/components/layout/SuperAdminLayout'
import BuildingLayout from '@/components/layout/BuildingLayout'

// Super Admin pages
import SuperAdminDashboard from '@/pages/super-admin/Dashboard'
import BuildingsPage from '@/pages/super-admin/Buildings'
import BillingPage from '@/pages/super-admin/Billing'
import SuperAdminSettings from '@/pages/super-admin/Settings'

// Building pages
import BuildingDashboard from '@/pages/building/Dashboard'
import AnnouncementsPage from '@/pages/building/Announcements'
import PaymentsPage from '@/pages/building/Payments'
import ResidentsPage from '@/pages/building/Residents'
import PollsPage from '@/pages/building/Polls'
import FilesPage from '@/pages/building/Files'
import BudgetPage from '@/pages/building/Budget'
import BuildingSettings from '@/pages/building/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '14px',
              borderRadius: '12px',
              border: '1px solid #e4e4f0',
              boxShadow: '0 8px 24px rgba(20,20,46,0.12)',
            },
            success: { iconTheme: { primary: '#059669', secondary: '#fff' } },
            error: { iconTheme: { primary: '#dc2626', secondary: '#fff' } },
          }}
        />
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Super Admin */}
          <Route path="/super-admin" element={
            <ProtectedRoute allowedRoles={['superAdmin']}>
              <SuperAdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<SuperAdminDashboard />} />
            <Route path="buildings" element={<BuildingsPage />} />
            <Route path="billing" element={<BillingPage />} />
            <Route path="settings" element={<SuperAdminSettings />} />
          </Route>

          {/* Building - Chairman */}
          <Route path="/building/:buildingId" element={
            <ProtectedRoute allowedRoles={['chairman']}>
              <BuildingLayout />
            </ProtectedRoute>
          }>
            <Route index element={<BuildingDashboard />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="residents" element={<ResidentsPage />} />
            <Route path="polls" element={<PollsPage />} />
            <Route path="files" element={<FilesPage />} />
            <Route path="budget" element={<BudgetPage />} />
            <Route path="settings" element={<BuildingSettings />} />
          </Route>

          {/* Building - Resident */}
          <Route path="/building/:buildingId/resident" element={
            <ProtectedRoute allowedRoles={['resident']}>
              <BuildingLayout />
            </ProtectedRoute>
          }>
            <Route index element={<BuildingDashboard />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="polls" element={<PollsPage />} />
            <Route path="files" element={<FilesPage />} />
            <Route path="settings" element={<BuildingSettings />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
