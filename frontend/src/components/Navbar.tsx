import { NavLink } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import {
  Bot,
  Download,
  Home,
  LibraryBig,
  Map,
  Menu,
  MessageSquareText,
  PackageSearch,
  Plus,
  Share,
  X,
} from 'lucide-react'
import { usePwaInstall } from '../hooks/usePwaInstall'

const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/library', label: 'Library', icon: LibraryBig },
  { to: '/navigate', label: 'Navigate', icon: Map },
  { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch },
  { to: '/voice', label: 'Student Voice', icon: MessageSquareText },
  { to: '/ask', label: 'Ask', icon: Bot },
]

export default function Navbar() {
  const [clickCount, setClickCount] = useState(0)
  const { isInstallable, install, isIOS, isInstalled } = usePwaInstall()
  const [showiOSModal, setShowiOSModal] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLogoClick = () => {
    setClickCount((prev) => {
      const newCount = prev + 1

      // Reset counter after 3 seconds if no more clicks
      setTimeout(() => setClickCount(0), 3000)

      if (newCount >= 5) {
        window.location.href = '/admin/login'
        return 0
      }
      return newCount
    })
  }

  // clickCount is used for Easter egg functionality (redirect to admin after 5 clicks)

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowiOSModal(true)
    } else {
      await install()
    }
  }

  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium transition duration-200 lg:gap-2 lg:px-3.5 lg:text-sm ${
      isActive
        ? 'bg-white/15 text-white ring-1 ring-white/20 after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-accent-400'
        : 'text-white/75 hover:bg-white/10 hover:text-white'
    }`

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-white/15 text-white ring-1 ring-white/15'
        : 'text-white/75 hover:bg-white/5 hover:text-white'
    }`

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-gradient-to-r from-brand-900 via-brand-800 to-brand-600 shadow-lg shadow-brand-950/20 backdrop-blur transition-colors duration-200 ${
        scrolled ? 'border-white/20' : 'border-white/10'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div
          className="flex min-w-0 cursor-pointer items-center gap-2.5 font-semibold text-white"
          onClick={() => (window.location.href = '/')}
        >
          <img
            src="/logos/cea-logo.png"
            alt="CEAVERSE Logo"
            className={`h-9 w-9 shrink-0 rounded-xl ring-1 ring-white/20 transition-all ${
              clickCount > 0 ? 'scale-110 ring-white' : ''
            }`}
            onClick={(e) => {
              e.stopPropagation()
              handleLogoClick()
            }}
          />
          <span className="truncate text-sm tracking-tight sm:text-lg">CEAVERSE</span>
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {links.map((link) => {
            const Icon = link.icon
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={navLinkClass}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span>{link.label}</span>
              </NavLink>
            )
          })}
          {(isInstallable || isIOS) && !isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              title="Install"
              aria-label="Install app"
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-white/75 transition duration-200 hover:bg-white/10 hover:text-white lg:px-3.5"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden />
              <span>Install</span>
            </button>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden />
          ) : (
            <Menu className="h-5 w-5" aria-hidden />
          )}
        </button>
      </div>

      {/* Mobile navigation panel */}
      {menuOpen && (
        <div
          id="mobile-nav-menu"
          ref={menuRef}
          className="border-t border-white/10 bg-gradient-to-b from-brand-800/95 to-brand-900/95 px-4 py-3 backdrop-blur md:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {links.map((link) => {
              const Icon = link.icon
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMenuOpen(false)}
                  className={mobileLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span>{link.label}</span>
                </NavLink>
              )
            })}
            {(isInstallable || isIOS) && !isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  handleInstallClick()
                }}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/5 hover:text-white"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden />
                <span>Install app</span>
              </button>
            )}
          </nav>
        </div>
      )}

      {showiOSModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowiOSModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-soft outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-4 sm:px-6">
              <h2 className="text-lg font-semibold text-slate-900">Install CEAVERSE</h2>
              <button
                type="button"
                onClick={() => setShowiOSModal(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="space-y-4 p-4 sm:p-6">
              <p className="text-sm text-slate-600">
                Install CEAVERSE on your iOS device for quick access and offline
                support.
              </p>

              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    1
                  </span>
                  <div className="flex-1">
                    <p className="font-medium">Tap the Share button</p>
                    <p className="mt-0.5 text-slate-500">
                      In Safari, tap the Share icon in the address bar
                    </p>
                  </div>
                  <Share className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                </li>

                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    2
                  </span>
                  <div className="flex-1">
                    <p className="font-medium">
                      Scroll down and tap "Add to Home Screen"
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      Find this option in the share menu
                    </p>
                  </div>
                  <Plus className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
                </li>

                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    3
                  </span>
                  <div className="flex-1">
                    <p className="font-medium">Tap "Add" in the top right</p>
                    <p className="mt-0.5 text-slate-500">
                      Confirm to add CEAVERSE to your home screen
                    </p>
                  </div>
                </li>
              </ol>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowiOSModal(false)}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
