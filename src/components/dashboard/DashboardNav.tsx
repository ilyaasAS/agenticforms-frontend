import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AgenticFormsLogo } from '../home/AgenticFormsLogo'
import { CreateButton } from './create/CreateButton'
import { WorkspaceSwitcher } from './workspace/WorkspaceSwitcher'
import { useAuth } from '../../auth/AuthContext'
import { CalendarIcon, FolderIcon, FormDocumentIcon, InboxIcon, LogOutIcon, SearchIcon, SettingsIcon, UserIcon, UsersIcon } from './DashboardIcons'
import { SHOW_ANALYTICS_NAV } from './cdaUiFlags'

const baseNavItems = [
  { label: 'Espace de travail', icon: FolderIcon, to: '/dashboard' },
  { label: 'Analyses & Réponses', icon: SearchIcon, to: '/dashboard/analytics' },
  { label: 'Réservations', icon: CalendarIcon, to: '/dashboard/bookings' },
  { label: 'Équipe', icon: UsersIcon, to: '/dashboard/team' },
  { label: 'Paramètres', icon: SettingsIcon, to: '/dashboard/settings' },
  { label: 'Mon Compte', icon: UserIcon, to: '/dashboard/account' },
] as const

function useNavItems() {
  return baseNavItems.filter(
    (item) => SHOW_ANALYTICS_NAV || item.to !== '/dashboard/analytics',
  )
}

const adminNavItems = [
  { label: 'Messages', icon: InboxIcon, to: '/admin/contact' },
  { label: 'Formulaires', icon: FormDocumentIcon, to: '/admin/forms' },
  { label: 'Utilisateurs', icon: UsersIcon, to: '/admin/users' },
] as const

function isNavActive(pathname: string, to: string) {
  if (to === '/dashboard') {
    return pathname === '/dashboard'
  }
  return pathname.startsWith(to)
}

function NavLinkItem({
  to,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  to: string
  label: string
  icon: (props: { className?: string }) => ReactNode
  active: boolean
  onClick?: () => void
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? 'bg-white/10 text-white'
          : 'text-white/70 hover:bg-white/5 hover:text-white'
      }`}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {label}
    </Link>
  )
}

function LogoutButton({ onClick }: { onClick?: () => void }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    onClick?.()
    navigate('/login', { replace: true })
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 transition hover:bg-white/5 hover:text-white"
    >
      <LogOutIcon className="h-5 w-5 shrink-0" />
      Déconnexion
    </button>
  )
}

export function DashboardSidebar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const navItems = useNavItems()
  const isAdmin = user?.role === 'ROLE_ADMIN'

  return (
    <div className="hidden shrink-0 self-start py-6 pl-6 pr-3 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:py-6">
      <aside className="flex h-full max-h-[calc(100dvh-3rem)] w-64 flex-col rounded-3xl bg-black px-5 pb-8 pt-8 text-white">
        <Link to="/dashboard" className="mb-8 flex items-center gap-3 hover:opacity-90">
          <AgenticFormsLogo className="h-10 w-10" />
          <span className="text-lg font-semibold tracking-tight">AgenticForms</span>
        </Link>

        <WorkspaceSwitcher />

        <CreateButton className="mb-8" />

        <nav className="flex flex-col gap-1">
          {navItems.map(({ label, icon, to }) => (
            <NavLinkItem
              key={to}
              to={to}
              label={label}
              icon={icon}
              active={isNavActive(pathname, to)}
            />
          ))}
          {isAdmin ? (
            <>
              <p className="mt-6 mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                Centre de commande
              </p>
              {adminNavItems.map(({ label, icon, to }) => (
                <NavLinkItem
                  key={to}
                  to={to}
                  label={label}
                  icon={icon}
                  active={isNavActive(pathname, to)}
                />
              ))}
            </>
          ) : null}
        </nav>

        <div className="flex-1" aria-hidden="true" />

        <LogoutButton />
      </aside>
    </div>
  )
}

export function DashboardMobileNav({
  isMenuOpen,
  onToggleMenu,
  onCloseMenu,
}: {
  isMenuOpen: boolean
  onToggleMenu: () => void
  onCloseMenu: () => void
}) {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const navItems = useNavItems()
  const isAdmin = user?.role === 'ROLE_ADMIN'

  return (
    <header className="w-full bg-black lg:hidden" style={{ backgroundColor: '#000000' }}>
      <nav className="flex items-center justify-between px-5 py-4">
        <Link to="/dashboard" className="flex items-center gap-3 hover:opacity-90">
          <AgenticFormsLogo className="h-9 w-9" />
          <span className="text-lg font-semibold tracking-tight text-white">AgenticForms</span>
        </Link>

        <button
          type="button"
          className="flex flex-col gap-1.5 p-1"
          aria-label="Menu"
          aria-expanded={isMenuOpen}
          onClick={onToggleMenu}
        >
          <span className="h-0.5 w-6 bg-white" />
          <span className="h-0.5 w-6 bg-white" />
          <span className="h-0.5 w-6 bg-white" />
        </button>
      </nav>

      {isMenuOpen && (
        <div className="border-t border-white/10 bg-black px-5 py-3">
          <WorkspaceSwitcher onMenuClose={onCloseMenu} />
          <CreateButton className="mb-3" onMenuToggle={(open) => !open && onCloseMenu()} />

          <nav className="flex flex-col gap-1">
            {navItems.map(({ label, icon, to }) => (
              <NavLinkItem
                key={to}
                to={to}
                label={label}
                icon={icon}
                active={isNavActive(pathname, to)}
                onClick={onCloseMenu}
              />
            ))}
            {isAdmin ? (
              <>
                <p className="mt-4 mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                  Centre de commande
                </p>
                {adminNavItems.map(({ label, icon, to }) => (
                  <NavLinkItem
                    key={to}
                    to={to}
                    label={label}
                    icon={icon}
                    active={isNavActive(pathname, to)}
                    onClick={onCloseMenu}
                  />
                ))}
              </>
            ) : null}
            <LogoutButton onClick={onCloseMenu} />
          </nav>
        </div>
      )}
    </header>
  )
}
