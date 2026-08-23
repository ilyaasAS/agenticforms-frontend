import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { HomeFooter } from '../home/HomeFooter'
import { CreateFlowModals } from './create/CreateFlowModals'
import { CreateFlowProvider } from './create/CreateFlowContext'
import { HeroPromptProvider } from './HeroPromptContext'
import { DashboardMobileNav, DashboardSidebar } from './DashboardNav'

export function DashboardLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <CreateFlowProvider>
      <HeroPromptProvider>
        <div className="flex min-h-dvh flex-col bg-white font-sans text-slate-900 antialiased">
          <div className="flex flex-1 items-start">
            <DashboardSidebar />

            <div className="flex min-w-0 flex-1 flex-col">
              <DashboardMobileNav
                isMenuOpen={isMenuOpen}
                onToggleMenu={() => setIsMenuOpen((value) => !value)}
                onCloseMenu={() => setIsMenuOpen(false)}
              />

              <Outlet />
            </div>
          </div>

          <HomeFooter />
          <CreateFlowModals />
        </div>
      </HeroPromptProvider>
    </CreateFlowProvider>
  )
}
