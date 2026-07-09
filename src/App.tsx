import { HomePage } from './components/home/HomePage'
import { LoginPage } from './components/auth/LoginPage'
import { SignupPage } from './components/auth/SignupPage'
import { ContactPage } from './components/contact/ContactPage'
import { CgvPage } from './components/legal/CgvPage'
import { CguPage } from './components/legal/CguPage'
import { MentionsLegalesPage } from './components/legal/MentionsLegalesPage'
import { PrivacyPage } from './components/legal/PrivacyPage'
import { Navigate, Route, Routes } from 'react-router-dom'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<SignupPage />} />
      <Route path="/cgv" element={<CgvPage />} />
      <Route path="/cgu" element={<CguPage />} />
      <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
