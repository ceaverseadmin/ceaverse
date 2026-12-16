/**
 * Shared design-system class constants. Import these instead of repeating
 * ad-hoc Tailwind strings so every surface stays visually consistent.
 */

export const pageContainer = 'mx-auto max-w-6xl px-4 sm:px-6'

export const pageContainerWide = 'mx-auto max-w-7xl px-4 sm:px-6'

export const eyebrowClass =
  'text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-600 sm:text-xs'

export const sectionTitleClass =
  'text-xl font-bold tracking-tight text-slate-900 sm:text-2xl'

export const cardClass = 'rounded-2xl border border-slate-200 bg-white shadow-card'

export const cardInteractiveClass =
  'rounded-2xl border border-slate-200 bg-white shadow-card transition-all duration-200 hover:border-brand-200 hover:shadow-card-hover'

export const inputClass =
  'block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

export const selectClass = `${inputClass} cursor-pointer appearance-none pr-9`

export const textareaClass = `${inputClass} resize-y`

export const buttonPrimaryClass =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-900/30 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50'

export const buttonPrimarySmClass =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-brand-900/25 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50'

export const buttonSecondaryClass =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50'

export const buttonGhostClass =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500'

export const iconButtonClass =
  'inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500'

export const badgeClass =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold'

export const tableContainerClass =
  'overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card'

export const tableHeadCellClass =
  'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500'

export const tableCellClass = 'px-4 py-3 text-sm text-slate-700'

export const tableRowClass =
  'border-t border-slate-100 transition-colors hover:bg-slate-50/70'

/** Active/inactive pill used for category and status filters. */
export function filterPillClass(active: boolean): string {
  return `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
    active
      ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-sm shadow-brand-600/25'
      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 hover:text-slate-900'
  }`
}

/** Rounded icon tile used on cards, stats, and feature columns. */
export const iconTileClass =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white'

export const modalBackdropClass =
  'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm'

export const emptyStateClass =
  'flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center'
