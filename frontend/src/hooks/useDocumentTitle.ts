import { useEffect } from 'react'

const SITE_NAME = 'CEAVERSE'

/** Sets the document title while the component is mounted. */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = title.includes(SITE_NAME) ? title : `${title} — ${SITE_NAME}`
    return () => {
      document.title = previous
    }
  }, [title])
}
