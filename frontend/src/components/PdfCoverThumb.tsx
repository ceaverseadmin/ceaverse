import { useState } from 'react'
import { Document, Page } from 'react-pdf'
import '../lib/pdfjs'

interface PdfCoverThumbProps {
  url: string
  title: string
  width?: number
}

/**
 * Renders the first page of a PDF as a cover thumbnail. Falls back to a
 * letter tile when the PDF cannot be loaded.
 */
export default function PdfCoverThumb({
  url,
  title,
  width = 320,
}: PdfCoverThumbProps) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span className="text-5xl font-bold text-brand-200">
        {title.charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <Document
      file={url}
      onLoadError={() => setFailed(true)}
      loading={
        <div className="h-full w-full animate-pulse bg-slate-200" aria-hidden />
      }
    >
      <Page
        pageNumber={1}
        width={width}
        renderTextLayer={false}
        renderAnnotationLayer={false}
      />
    </Document>
  )
}
