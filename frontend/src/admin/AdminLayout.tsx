import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bot,
  FileText,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  Search,
  ShieldCheck,
  UserCircle2,
  Users,
  Eye,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const links = [
  { to: '/admin/dashboard', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/admin/library', label: 'Library', icon: LibraryBig },
  { to: '/admin/lost-found', label: 'Lost & Found', icon: Search },
  { to: '/admin/voice', label: 'Student Voice', icon: MessageSquareText },
  { to: '/admin/content', label: 'Site Content', icon: FileText },
  { to: '/admin/navigate', label: 'Navigate', icon: Map },
  { to: '/admin/assistant', label: 'Assistant', icon: Bot },
  { to: '/admin/admin', label: 'Admin Management', superOnly: true, icon: ShieldCheck },
  { to: '/admin/users', label: 'Users', superOnly: true, icon: Users },
  {
    to: '/admin/activity-logs',
    label: 'Activity Logs',
    superOnly: true,
    icon: Activity,
  },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle2 },
]

export default function AdminLayout() {
  useDocumentTitle('Admin')
  const { user, logout, isSuperAdmin } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/admin/login')
  }

  const close = () => setOpen(false)

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-brand-900/60 bg-brand-950/90 px-4 text-white shadow-lg shadow-brand-950/10 backdrop-blur lg:hidden">
        <button
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <span className="text-sm font-semibold tracking-tight">CEAVERSE Admin</span>
      </header>

      {/* Sidebar backdrop (mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-brand-950 text-slate-200 shadow-2xl shadow-black/20 transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-brand-900 px-5">
          <img
            src="/logos/cea-logo.png"
            alt="CEAVERSE Logo"
            className="h-8 w-8 rounded-lg ring-1 ring-white/20"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">CEAVERSE Admin</p>
            <p className="truncate text-xs text-slate-400">
              {user?.role.replace('_', ' ')}
            </p>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {links
            .filter((link) => !link.superOnly || isSuperAdmin)
            .map((link) => {
              const Icon = link.icon

              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={close}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition duration-200 ${
                      isActive
                        ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/10'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{link.label}</span>
                </NavLink>
              )
            })}
        </nav>
        <div className="shrink-0 border-t border-brand-900 p-3">
          <Link
            to="/"
            onClick={close}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
          >
            <Eye className="h-4 w-4 shrink-0" />
            <span>View site</span>
          </Link>
          <button
            onClick={handleLogout}
            className="mt-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-brand-300 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="min-w-0 lg:ml-60">
        <Outlet />
      </main>
    </div>
  )
}
