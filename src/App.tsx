import { HomePage } from './components/home/HomePage'
import { DashboardPage } from './components/dashboard/DashboardPage'
import { AccountPage } from './components/dashboard/AccountPage'
import { SettingsPage } from './components/dashboard/SettingsPage'
import { AnalyticsPage } from './components/dashboard/AnalyticsPage'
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
import { ContactPage } from './components/contact/ContactPage'
import { CgvPage } from './components/legal/CgvPage'
import { CguPage } from './components/legal/CguPage'
import { MentionsLegalesPage } from './components/legal/MentionsLegalesPage'
import { PrivacyPage } from './components/legal/PrivacyPage'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { MeRedirect } from './auth/MeRedirect'
import { PublicFormPage } from './components/public/PublicFormPage'
import { Navigate, Route, Routes } from 'react-router-dom'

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
        <Route path="/me" element={<MeRedirect />} />

        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/dashboard/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
        <Route path="/dashboard/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
        <Route path="/dashboard/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />

        <Route path="/dashboard/forms/new/theme" element={<ProtectedRoute><FormThemePage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/new/import/ai" element={<ProtectedRoute><AiImportBuilderPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/new/import/pdf" element={<ProtectedRoute><PdfToFormPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/edit" element={<ProtectedRoute><FormEditPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/integrate" element={<ProtectedRoute><FormIntegratePage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/workflows/new" element={<ProtectedRoute><FormWorkflowEditorPage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/share" element={<ProtectedRoute><FormSharePage /></ProtectedRoute>} />
        <Route path="/dashboard/forms/:formId/results" element={<ProtectedRoute><FormResultsPage /></ProtectedRoute>} />

        <Route path="/t/:formId" element={<PublicFormPage />} />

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
