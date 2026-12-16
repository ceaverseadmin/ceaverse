import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Code2, Globe, Mail, UserRound } from 'lucide-react'
import { Modal } from './Modal'

interface CommitteeMember {
  name: string
  role: string
  avatar?: string
}

// Committee member photos live in /dev_pics/<name>.jpg; members without a
// photo fall back to a generic avatar.
const COMMITTEE_MEMBERS: CommitteeMember[] = [
  {
    name: 'Jethro Gianan',
    role: 'Founder / EACSC President',
  },
  {
    name: 'Kevin B. Bueno',
    role: 'Full-Stack Developer',
  },
  {
    name: 'Mica Alano',
    role: 'Frontend Developer',
  },
  {
    name: 'Jush Valenzuela',
    role: 'WebDev Committee',
  },
  {
    name: 'Gabriel Velza',
    role: 'WebDev Committee',
  },
  {
    name: 'Jayver Cruz',
    role: 'WebDev Committee',
  },
  {
    name: 'Jhan Lorenz Bongon',
    role: 'WebDev Committee',
  },
  {
    name: 'Greg Justine Kyle Din',
    role: 'WebDev Committee',
  },
]

function MemberAvatar({ name, avatar }: { name: string; avatar?: string }) {
  const [imgError, setImgError] = useState(false)

  if (avatar && !imgError) {
    return (
      <img
        src={avatar}
        alt={name}
        onError={() => setImgError(true)}
        className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-brand-100"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-400 ring-2 ring-brand-100"
    >
      <UserRound className="h-7 w-7" />
    </div>
  )
}

function FacebookIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z" />
    </svg>
  )
}

export default function Footer() {
  const [showCommittee, setShowCommittee] = useState(false)

  return (
    <footer className="relative border-t border-brand-800 text-white">
      <img
        src="/backgrounds/labldg.png"
        alt=""
        aria-hidden
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-b from-brand-900/85 via-brand-800/80 to-brand-700/85"
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-12">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/90">
            CEAVERSE Web Portal
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
            A joint project of Engineering and Architecture - College Student Council
            (EA-CSC) together with Institute of Computer Engineers of the Philippines.
            Student Edition - CatSU Chapter (ICPEP.SE CatSU)
          </p>
          <div className="mt-4">
            <a
              href="mailto:ceaverseadmin@gmail.com"
              className="inline-flex items-center gap-2 text-sm text-white/75 transition hover:text-white"
            >
              <Mail className="h-4 w-4 shrink-0" />
              <span className="break-all">ceaverseadmin@gmail.com</span>
            </a>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <a
              href="https://www.facebook.com/profile.php?id=61577939823028"
              target="_blank"
              rel="noreferrer"
              aria-label="EA-CSC on Facebook"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-white hover:text-white"
            >
              <img
                src="/logos/eacsc.png"
                alt="EA-CSC Logo"
                className="h-7 w-7 rounded-full bg-white object-contain"
              />
            </a>
            <a
              href="https://www.facebook.com/Icpep.seCatSu"
              target="_blank"
              rel="noreferrer"
              aria-label="ICpEP.SE CatSU Chapter on Facebook"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-white hover:text-white"
            >
              <img
                src="/logos/icpep.png"
                alt="ICpEP Logo"
                className="h-7 w-7 object-contain"
              />
            </a>
            <div className="ml-1 flex items-center gap-2">
              <a
                href="https://www.facebook.com/profile.php?id=61577939823028"
                target="_blank"
                rel="noreferrer"
                aria-label="CEAVERSE on Facebook"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-white hover:text-white"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a
                href="#"
                aria-label="CEAVERSE website"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition hover:border-white hover:text-white"
              >
                <Globe className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/90">
            Resources
          </p>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link className="hover:text-white" to="/library">
                Library
              </Link>
            </li>
            <li>
              <Link className="hover:text-white" to="/navigate">
                Navigate
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/90">
            Community
          </p>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link className="hover:text-white" to="/lost-found">
                Lost &amp; Found
              </Link>
            </li>
            <li>
              <Link className="hover:text-white" to="/voice">
                Student Voice
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10 py-5 text-center text-xs text-white/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2 px-4 sm:px-6 md:flex-row md:gap-3">
          <p>© 2026</p>
          <span className="flex items-center gap-1.5">
            <a
              href="https://www.facebook.com/profile.php?id=61577939823028"
              target="_blank"
              rel="noreferrer"
              aria-label="EA-CSC on Facebook"
              className="hover:text-white"
            >
              EA-CSC
            </a>
            <span className="text-white/60">x</span>
            <a
              href="https://www.facebook.com/Icpep.seCatSu"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              ICpEP.SE CatSU Chapter
            </a>
          </span>
        </div>
        <div className="mt-1.5 px-4">
          <button
            type="button"
            onClick={() => setShowCommittee(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-white/75 underline decoration-white/30 underline-offset-4 transition hover:text-white hover:decoration-white"
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden />
            <span>Developed by CeaVerse Committee</span>
          </button>
        </div>
      </div>

      {showCommittee && (
        <Modal
          title="CeaVerse Committee"
          onClose={() => setShowCommittee(false)}
          size="lg"
        >
          <p className="text-sm text-slate-600">
            Meet the developers and contributors behind the CEAVERSE Web Portal.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {COMMITTEE_MEMBERS.map((member) => (
              <div
                key={`${member.name}-${member.role}`}
                className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <MemberAvatar name={member.name} avatar={member.avatar} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{member.name}</p>
                  <p className="mt-0.5 text-xs font-medium text-brand-700">
                    {member.role}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </footer>
  )
}
