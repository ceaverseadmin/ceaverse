import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import {
  Download,
  Home,
  LibraryBig,
  Map,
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
  { to: '/lost-found', label: 'Lost & Found', icon: PackageSearch },
  { to: '/voice', label: 'Student Voice', icon: MessageSquareText },
  { to: '/navigate', label: 'Navigate', icon: Map },
]

export default function Navbar() {
  const [clickCount, setClickCount] = useState(0)
  const { isInstallable, install, isIOS, isInstalled } = usePwaInstall()
  const [showiOSModal, setShowiOSModal] = useState(false)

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

  const navButtonClass = ({ isActive }: { isActive: boolean }) =>
    `group relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition sm:h-10 sm:w-10 ${
      isActive
        ? 'bg-white text-brand-950 shadow-sm ring-1 ring-white'
        : 'bg-white/5 text-white/80 ring-1 ring-white/10 hover:bg-white/15 hover:text-white hover:ring-white/25'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-brand-900/60 bg-brand-950/90 shadow-lg shadow-brand-950/20 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
        <div
          className="flex shrink-0 cursor-pointer items-center gap-2 font-semibold text-white sm:gap-2.5"
          onClick={() => (window.location.href = '/')}
        >
          <img
            src="/cea-logo.png"
            alt="CEAVERSE Logo"
            className={`h-8 w-8 rounded-xl ring-1 ring-white/20 transition-all sm:h-9 sm:w-9 ${
              clickCount > 0 ? 'scale-110 ring-white' : ''
            }`}
            onClick={(e) => {
              e.stopPropagation()
              handleLogoClick()
            }}
          />
          <span className="text-sm tracking-tight sm:text-lg">CEAVERSE</span>
        </div>
        <nav
          aria-label="Primary navigation"
          className="nav-scrollbar flex items-center gap-1.5 overflow-x-auto py-1 md:overflow-visible"
        >
          {links.map((link) => {
            const Icon = link.icon
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                aria-label={link.label}
                className={navButtonClass}
              >
                <Icon
                  className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]"
                  aria-hidden
                />
                <span className="pointer-events-none absolute top-full left-1/2 z-50 mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 md:block">
                  {link.label}
                </span>
              </NavLink>
            )
          })}
          {(isInstallable || isIOS) && !isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="group relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/5 text-white/80 ring-1 ring-white/10 transition hover:bg-white/15 hover:text-white hover:ring-white/25 sm:h-10 sm:w-10"
              aria-label="Install app"
            >
              <Download
                className="h-4 w-4 shrink-0 sm:h-[18px] sm:w-[18px]"
                aria-hidden
              />
              <span className="pointer-events-none absolute top-full left-1/2 z-50 mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 md:block">
                Install
              </span>
            </button>
          )}
        </nav>
      </div>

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
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4">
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
