import { FeaturesSection } from './FeaturesSection'
import { HeroSection } from './HeroSection'
import { HomeFooter } from './HomeFooter'
import { HomeNavbar } from './HomeNavbar'
import { SocialProofSection } from './SocialProofSection'

// Page d'accueil principale : assemble les différentes sections du site
export function HomePage() {
  return (
    <main className="min-h-screen w-full bg-white text-slate-900 antialiased font-sans">
      {/* Barre de navigation */}
      <HomeNavbar loginTo="/login" signupTo="/register" />
      
      {/* Section Héro : accroche principale */}
      <HeroSection authTo="/login" />
      
      {/* Section preuve sociale : logos des partenaires */}
      <SocialProofSection />
      
      {/* Section des fonctionnalités clés */}
      <FeaturesSection />
      
      {/* Pied de page */}
      <HomeFooter />
    </main>
  )
}