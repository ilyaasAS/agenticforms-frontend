import { HomePage } from './components/home/HomePage'
import { DashboardPage } from './components/dashboard/DashboardPage'
import { AccountPage } from './components/dashboard/AccountPage'
import { SettingsPage } from './components/dashboard/SettingsPage'
import { TeamMembersPage } from './components/dashboard/TeamMembersPage'
import { AnalyticsPage } from './components/dashboard/AnalyticsPage'
import { BookingsPage } from './components/dashboard/BookingsPage'
import { FormEditorProvider } from './components/dashboard/forms/FormEditorContext'
import { FormThemePage } from './components/dashboard/forms/FormThemePage'
import { FormEditPage } from './components/dashboard/forms/FormEditPage'
import { FormIntegratePage } from './components/dashboard/forms/FormIntegratePage'
import { FormWorkflowEditorPage } from './components/dashboard/forms/FormWorkflowEditorPage'
import { FormSharePage } from './components/dashboard/forms/FormSharePage'
import { FormResultsPage } from './components/dashboard/forms/FormResultsPage'
import { AiImportBuilderPage } from './components/dashboard/create/AiImportBuilderPage'
import { PdfToFormPage } from './components/dashboard/create/PdfToFormPage'
import { LoginPage } from './components/auth/LoginPage'
import { SignupPage } from './components/auth/SignupPage'
import { ForgotPasswordPage } from './components/auth/ForgotPasswordPage'
import { ResetPasswordPage } from './components/auth/ResetPasswordPage'
import { VerifyEmailPage } from './components/auth/VerifyEmailPage'
import { OAuth2RedirectHandler } from './components/auth/OAuth2RedirectHandler'
import { CalendlyOAuthCallbackPage } from './components/builder/scheduling/CalendlyOAuthCallbackPage'
import { CalendlySwitchAccountPage } from './components/builder/scheduling/CalendlySwitchAccountPage'
import { GoogleCalendarOAuthCallbackPage } from './components/builder/scheduling/GoogleCalendarOAuthCallbackPage'
import { StripeOAuthCallbackPage } from './components/builder/payment/StripeOAuthCallbackPage'
import { FormGoogleLoginOAuthCallbackPage } from './components/builder/login/FormGoogleLoginOAuthCallbackPage'
import { ContactPage } from './components/contact/ContactPage'
import { CgvPage } from './components/legal/CgvPage'
import { CguPage } from './components/legal/CguPage'
import { MentionsLegalesPage } from './components/legal/MentionsLegalesPage'
import { PrivacyPage } from './components/legal/PrivacyPage'
import { AdminRoute } from './auth/AdminRoute'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { AdminContactPage } from './components/dashboard/AdminContactPage'
import { AdminFormsPage } from './components/dashboard/AdminFormsPage'
import { AdminUsersPage } from './components/dashboard/AdminUsersPage'
import { MeRedirect } from './auth/MeRedirect'
import { BookingCancelPage } from './components/public/BookingCancelPage'
import { PublicFormPage } from './components/public/PublicFormPage'
import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardLayout } from './components/dashboard/DashboardLayout'

function App() {
  return (
    <FormEditorProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/oauth2/redirect" element={<OAuth2RedirectHandler />} />
        <Route path="/integrations/calendly/callback" element={<CalendlyOAuthCallbackPage />} />
        <Route path="/integrations/calendly/switch" element={<CalendlySwitchAccountPage />} />
        <Route path="/integrations/google-calendar/callback" element={<GoogleCalendarOAuthCallbackPage />} />
        <Route path="/integrations/stripe/callback" element={<StripeOAuthCallbackPage />} />
        <Route path="/integrations/form-login/google/callback" element={<FormGoogleLoginOAuthCallbackPage />} />
        <Route path="/me" element={<MeRedirect />} />

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dashboard/account" element={<AccountPage />} />
          <Route path="/dashboard/settings" element={<SettingsPage />} />
          <Route path="/dashboard/team" element={<TeamMembersPage />} />
          <Route path="/dashboard/analytics" element={<AnalyticsPage />} />
          <Route path="/dashboard/bookings" element={<BookingsPage />} />
          <Route
            path="/admin/contact"
            element={
              <AdminRoute>
                <AdminContactPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/forms"
            element={
              <AdminRoute>
                <AdminFormsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <AdminUsersPage />
              </AdminRoute>
            }
          />
        </Route>

        <Route path="/dashboard/forms/new/theme" element={<ProtectedRoute><FormThemePage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/new/import/ai" element={<ProtectedRoute><AiImportBuilderPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/new/import/pdf" element={<ProtectedRoute><PdfToFormPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/edit" element={<ProtectedRoute><FormEditPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/integrate" element={<ProtectedRoute><FormIntegratePage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/workflows/new" element={<ProtectedRoute><FormWorkflowEditorPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/share" element={<ProtectedRoute><FormSharePage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/results" element={<ProtectedRoute><FormResultsPage /></ProtectedRoute>} />

        <Route path="/t/:formId" element={<PublicFormPage />} />
        <Route path="/booking/:formId/cancel/:eventId" element={<BookingCancelPage />} />
        <Route path="/booking/:formId/manage/:eventId" element={<BookingCancelPage />} />

        <Route path="/cgv" element={<CgvPage />} />
        <Route path="/cgu" element={<CguPage />} />
        <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/contact" element={<ContactPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </FormEditorProvider>
  )
}

export default App
