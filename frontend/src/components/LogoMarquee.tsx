import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import { OrgFeedbackModal } from './OrgFeedbackModal'
import { fetchSubOrganizations } from '../lib/services'
import type { SubOrganization } from '../lib/types'

export function LogoMarquee() {
  const [feedbackOrg, setFeedbackOrg] = useState<SubOrganization | null>(null)
  const { data, isLoading } = useQuery({
    queryKey: ['sub-organizations'],
    queryFn: fetchSubOrganizations,
    staleTime: 300_000,
  })

  const orgs = data?.results ?? []

  if (isLoading) {
    return (
      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-2xl bg-slate-100"
          />
        ))}
      </div>
    )
  }

  if (orgs.length === 0) return null

  return (
    <>
      <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {orgs.map((org) => (
          <li key={org.id}>
            <div className="flex h-full flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-card transition hover:border-brand-200 hover:shadow-card-hover">
              {org.url ? (
                <a
                  href={org.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-col items-center"
                >
                  <OrgLogo org={org} />
                  <p className="mt-3 text-sm font-medium text-slate-900">
                    {org.name}
                  </p>
                </a>
              ) : (
                <>
                  <OrgLogo org={org} />
                  <p className="mt-3 text-sm font-medium text-slate-900">
                    {org.name}
                  </p>
                </>
              )}
              {org.can_receive_feedback && (
                <button
                  type="button"
                  onClick={() => setFeedbackOrg(org)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 ring-1 ring-brand-100 transition hover:bg-brand-600 hover:text-white hover:ring-brand-600"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden />
                  Send feedback
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {feedbackOrg && (
        <OrgFeedbackModal org={feedbackOrg} onClose={() => setFeedbackOrg(null)} />
      )}
    </>
  )
}

function OrgLogo({ org }: { org: SubOrganization }) {
  return (
    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white sm:h-24 sm:w-24">
      {org.logo ? (
        <img src={org.logo} alt={org.name} className="h-full w-full object-cover" />
      ) : (
        <span className="text-2xl font-bold text-slate-300">
          {org.name.charAt(0)}
        </span>
      )}
    </div>
  )
}
