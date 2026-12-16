import { Component, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Unhandled render error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#faf9f7] px-4 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <AlertTriangle className="h-7 w-7" aria-hidden />
          </span>
          <h1 className="mt-6 text-2xl font-bold text-slate-900">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-sm text-sm text-slate-600">
            An unexpected error occurred. You can reload the page to try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 inline-flex cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand-900/30 transition hover:brightness-110"
          >
            Reload page
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
