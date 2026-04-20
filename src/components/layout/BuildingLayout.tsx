import { useState } from 'react'
import { NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { useBuildingData } from '@/hooks/useBuildingData'
import toast from 'react-hot-toast'
import {
  Building2, LayoutDashboard, Megaphone, CreditCard,
  Users, BarChart3, FileText, Vote, Settings,
  LogOut, Globe, Menu, Bell, ChevronLeft, ChevronRight
} from 'lucide-react'

export default function BuildingLayout() {
  const { t, i18n } = useTranslation()
  const { appUser, logout } = useAuth()
  const navigate = useNavigate()
  const { buildingId } = useParams()
  const { building } = useBuildingData(buildingId!)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const isChairman = appUser?.role === 'chairman'
  const base = isChairman ? `/building/${buildingId}` : `/building/${buildingId}/resident`

  const handleLogout = async () => {
    await logout()
    toast.success(t('auth.logoutSuccess'))
    navigate('/login')
  }

  const toggleLang = () => {
    i18n.changeLanguage(i18n.language === 'ka' ? 'en' : 'ka')
  }

  const chairmanNav = [
    { to: base, icon: LayoutDashboard, label: t('building.dashboard'), end: true },
    { to: `${base}/announcements`, icon: Megaphone, label: t('building.announcements') },
    { to: `${base}/payments`, icon: CreditCard, label: t('building.payments') },
    { to: `${base}/residents`, icon: Users, label: t('building.residents') },
    { to: `${base}/polls`, icon: Vote, label: t('building.polls') },
    { to: `${base}/files`, icon: FileText, label: t('building.files') },
    { to: `${base}/budget`, icon: BarChart3, label: t('building.budget') },
    { to: `${base}/settings`, icon: Settings, label: t('building.settings') },
  ]

  const residentNav = [
    { to: base, icon: LayoutDashboard, label: t('building.dashboard'), end: true },
    { to: `${base}/announcements`, icon: Megaphone, label: t('building.announcements') },
    { to: `${base}/payments`, icon: CreditCard, label: t('building.payments') },
    { to: `${base}/polls`, icon: Vote, label: t('building.polls') },
    { to: `${base}/files`, icon: FileText, label: t('building.files') },
  ]

  const navItems = isChairman ? chairmanNav : residentNav

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className={`flex items-center gap-3 px-4 py-5 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-9 h-9 marte-gradient rounded-xl flex items-center justify-center flex-shrink-0 shadow-glow">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="font-display font-bold text-white text-base leading-tight line-clamp-1">
              {building?.name || 'Marte'}
            </div>
            <div className="text-xs text-brand-300 mt-0.5">
              {isChairman ? 'Chairman' : 'Resident'}
            </div>
          </div>
        )}
      </div>

      <div className="px-3 mb-2"><div className="h-px bg-white/10" /></div>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto py-2">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              isActive ? 'sidebar-item-active' : 'sidebar-item-inactive text-white/70 hover:text-white hover:bg-white/10'
            }
            onClick={() => setMobileOpen(false)}
          >
            <item.icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 pb-4 space-y-0.5">
        <div className="h-px bg-white/10 mb-2" />
        {!collapsed && (
          <div className="px-3 py-2 mb-1">
            <div className="text-xs text-white/40 mb-1">ანგარიში</div>
            <div className="text-sm text-white font-medium truncate">{appUser?.displayName}</div>
            {appUser?.apartmentNumber && (
              <div className="text-xs text-white/50">ბინა #{appUser.apartmentNumber}</div>
            )}
          </div>
        )}
        <button onClick={toggleLang} className="sidebar-item text-white/70 hover:text-white hover:bg-white/10 w-full">
          <Globe size={18} className="flex-shrink-0" />
          {!collapsed && <span>{i18n.language === 'ka' ? 'English' : 'ქართული'}</span>}
        </button>
        <button onClick={handleLogout} className="sidebar-item text-white/70 hover:text-red-300 hover:bg-red-500/10 w-full">
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>{t('auth.logout')}</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-surface-50">
      <aside className={`hidden md:flex flex-col sidebar-bg transition-all duration-300 flex-shrink-0 relative ${collapsed ? 'w-16' : 'w-60'}`}>
        <SidebarContent />
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute top-20 -right-3 w-6 h-6 bg-brand-600 rounded-full flex items-center justify-center text-white shadow-md hover:bg-brand-700 transition-colors z-10"
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 sidebar-bg z-50"><SidebarContent /></aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-surface-0 border-b border-surface-200 flex items-center px-4 gap-3 flex-shrink-0">
          <button className="md:hidden btn-ghost p-2" onClick={() => setMobileOpen(true)}>
            <Menu size={18} />
          </button>
          <div className="flex-1 hidden md:block">
            <span className="text-sm text-surface-500">{building?.address}</span>
          </div>
          <button className="btn-ghost p-2 relative"><Bell size={18} /></button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 marte-gradient rounded-lg flex items-center justify-center text-white text-sm font-bold">
              {appUser?.displayName?.[0]?.toUpperCase()}
            </div>
            <span className="text-sm font-medium text-surface-700 hidden sm:block">{appUser?.displayName}</span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
