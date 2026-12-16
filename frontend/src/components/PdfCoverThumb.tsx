import { useEffect, useRef, useState } from 'react'
import { Document, Page } from 'react-pdf'
import '../lib/pdfjs'

interface PdfCoverThumbProps {
  url: string
  title: string
  width?: number
}

/**
 * Renders the first page of a PDF as a cover thumbnail, scaled to fit its
 * container. Falls back to a letter tile when the PDF cannot be loaded.
 */
export default function PdfCoverThumb({ url, title, width = 320 }: PdfCoverThumbProps) {
  const [failed, setFailed] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const [pageWidth, setPageWidth] = useState(0)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() =>
        setPageWidth(Math.max(0, Math.floor(element.clientWidth))),
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  if (failed) {
    return (
      <span className="text-5xl font-bold text-brand-200">
        {title.charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <div
      ref={containerRef}
      className="flex h-full w-full items-center justify-center overflow-hidden"
    >
      {pageWidth > 0 && (
        <Document
          file={url}
          onLoadError={() => setFailed(true)}
          loading={
            <div className="h-full w-full animate-pulse bg-slate-200" aria-hidden />
          }
        >
          <Page
            pageNumber={1}
            width={Math.min(width, pageWidth)}
            renderTextLayer={false}
            renderAnnotationLayer={false}
          />
        </Document>
      )}
    </div>
  )
}
