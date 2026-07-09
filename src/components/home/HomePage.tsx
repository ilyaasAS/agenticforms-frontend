import { FeaturesSection } from './FeaturesSection'
import { HeroSection } from './HeroSection'
import { HomeFooter } from './HomeFooter'
import { HomeNavbar } from './HomeNavbar'
import { SocialProofSection } from './SocialProofSection'

export function HomePage() {
  return (
    <main className="min-h-screen w-full bg-white text-slate-900 antialiased font-sans">
      <HomeNavbar loginTo="/login" signupTo="/register" />
      <HeroSection authTo="/login" />
      <SocialProofSection />
      <FeaturesSection />
      <HomeFooter />
    </main>
  )
}