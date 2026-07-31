import { useState, type ReactNode } from 'react'
import { HomeFooter } from '../home/HomeFooter'
import { CreateFlowModals } from './create/CreateFlowModals'
import { CreateFlowProvider } from './create/CreateFlowContext'
import { HeroPromptProvider } from './HeroPromptContext'
import { DashboardMobileNav, DashboardSidebar } from './DashboardNav'

type DashboardLayoutProps = {
  children: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <CreateFlowProvider>
      <HeroPromptProvider>
        <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900 antialiased">
          <div className="flex flex-1">
            <DashboardSidebar />

            <div className="flex min-w-0 flex-1 flex-col">
              <DashboardMobileNav
                isMenuOpen={isMenuOpen}
                onToggleMenu={() => setIsMenuOpen((value) => !value)}
                onCloseMenu={() => setIsMenuOpen(false)}
              />

              {children}
            </div>
          </div>

          <HomeFooter />
          <CreateFlowModals />
        </div>
      </HeroPromptProvider>
    </CreateFlowProvider>
  )
}
