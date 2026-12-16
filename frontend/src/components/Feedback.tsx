import type { ReactNode } from 'react'
import { AlertTriangle, Inbox } from 'lucide-react'
import { emptyStateClass, eyebrowClass } from '../lib/ui'

export function ErrorState({
  message = 'Something went wrong.',
  action,
}: {
  message?: string
  action?: ReactNode
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50/80 p-4 text-sm text-brand-800"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
      <div className="min-w-0 flex-1">
        <p>{message}</p>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className={emptyStateClass}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
        <Inbox className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="mt-4 font-semibold text-slate-900">{title}</h2>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <p className={eyebrowClass}>{eyebrow}</p>}
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight break-words text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-sm text-slate-600 sm:text-base">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  )
}
