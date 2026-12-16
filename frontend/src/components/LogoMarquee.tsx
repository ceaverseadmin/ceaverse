import { useQuery } from '@tanstack/react-query'
import { fetchSubOrganizations } from '../lib/services'

export function LogoMarquee() {
  const { data, isLoading } = useQuery({
    queryKey: ['sub-organizations'],
    queryFn: fetchSubOrganizations,
    staleTime: 300_000,
  })

  const orgs = data?.results ?? []

  if (isLoading) {
    return (
      <div className="mt-10 flex justify-center">
        <div className="h-24 w-24 animate-pulse rounded-full bg-slate-100" />
      </div>
    )
  }

  if (orgs.length === 0) return null

  return (
    <div className="relative mt-10 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <ul className="flex w-max animate-marquee items-center hover:[animation-play-state:paused] motion-reduce:animate-none">
        {[...orgs, ...orgs].map((org, index) => {
          const href = org.facebook_url || org.url || null
          const inner = (
            <div className="mr-8 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white p-2 shadow-card transition duration-200 group-hover:border-brand-300 group-hover:shadow-card-hover sm:h-24 sm:w-24">
              {org.logo ? (
                <img
                  src={org.logo}
                  alt={index < orgs.length ? org.name : ''}
                  loading="lazy"
                  className="h-full w-full object-contain grayscale transition duration-300 group-hover:grayscale-0"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-slate-300">
                  {org.name.charAt(0)}
                </div>
              )}
            </div>
          )
          return (
            <li
              key={`${org.id}-${index}`}
              aria-hidden={index >= orgs.length}
              className="group shrink-0"
            >
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  title={org.name}
                  tabIndex={index < orgs.length ? 0 : -1}
                >
                  {inner}
                </a>
              ) : (
                <span title={org.name}>{inner}</span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
