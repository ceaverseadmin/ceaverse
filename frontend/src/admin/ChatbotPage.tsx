import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { api, apiErrorMessage, unwrap } from '../lib/api'
import type { ApiEnvelope } from '../lib/types'

interface Answer {
  answer: string
  sql: string
  columns: string[]
  rows: (string | number | boolean | null)[][]
  truncated: boolean
}

interface Turn {
  question: string
  result?: Answer
  error?: string
}

export default function ChatbotPage({ isPublic = false }: { isPublic?: boolean }) {
  const endpoint = isPublic ? '/chatbot/public/' : '/chatbot/ask/'
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (turns.length) {
      end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [turns, loading])

  const ask = async (event: FormEvent) => {
    event.preventDefault()
    const question = input.trim()
    if (!question || loading) return
    const history = turns
      .filter((t) => t.result)
      .slice(-6)
      .map((t) => ({ question: t.question, sql: t.result?.sql ?? '' }))
    setInput('')
    setLoading(true)
    setTurns((prev) => [...prev, { question }])
    let update: Partial<Turn>
    try {
      const { data } = await api.post<ApiEnvelope<Answer>>(endpoint, {
        question,
        history,
      })
      update = { result: unwrap(data) }
    } catch (error) {
      update = { error: apiErrorMessage(error) }
    }
    setTurns((prev) => [...prev.slice(0, -1), { question, ...update }])
    setLoading(false)
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-3xl flex-col p-4 lg:min-h-dvh">
      <h1 className="text-xl font-semibold text-slate-900">
        {isPublic ? 'Ask CEAVERSE' : 'Database Assistant'}
      </h1>
      <div className="flex-1 space-y-4 py-4" aria-live="polite">
        {turns.length === 0 && (
          <p className="text-sm text-slate-500">
            {isPublic
              ? 'Try “Where is the library?” or “Any modules for 2nd year BSCpE?” Your questions are sent to an AI service, so leave out personal details.'
              : 'Try “How many lost items are still open?” or “Which building has the most rooms?”'}
          </p>
        )}
        {turns.map((turn, index) => (
          <div key={index} className="space-y-2">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-brand-950 px-4 py-2 text-sm text-white">
              {turn.question}
            </p>
            {turn.error && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {turn.error}
              </p>
            )}
            {turn.result && (
              <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
                <p className="whitespace-pre-wrap">{turn.result.answer}</p>
                {turn.result.rows.length > 0 && (
                  <div className="max-h-80 overflow-auto">
                    <table className="min-w-full text-left text-xs">
                      <thead>
                        <tr>
                          {turn.result.columns.map((column, i) => (
                            <th key={i} className="border-b px-2 py-1 font-semibold">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {turn.result.rows.map((row, r) => (
                          <tr key={r}>
                            {row.map((cell, c) => (
                              <td
                                key={c}
                                className="border-b border-slate-100 px-2 py-1"
                              >
                                {cell === null ? '—' : String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {turn.result.truncated && (
                  <p className="text-xs text-slate-500">Showing the first rows only.</p>
                )}
              </div>
            )}
          </div>
        ))}
        {loading && <p className="animate-pulse text-sm text-slate-500">Thinking…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={ask} className="sticky bottom-0 flex gap-2 bg-slate-50 py-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          aria-label="Your question"
          placeholder="Ask about the portal’s data"
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-xl bg-brand-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  )
}
