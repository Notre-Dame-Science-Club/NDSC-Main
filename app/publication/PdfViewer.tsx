"use client";

import { useState } from "react";

// Large issues exceed the document preview service's size limit. Keep the
// publication on the club's own host and let the browser display the PDF.
export default function PdfViewer({ url, flipbookUrl }: { url: string; flipbookUrl?: string | null }) {
  const [failed, setFailed] = useState(false);
  if (flipbookUrl) {
    return <iframe allowFullScreen allow="clipboard-write" className="fp-iframe"
      src={flipbookUrl} title="Flip book" />;
  }
  if (!url) return <p>This issue has no file attached yet.</p>;
  // The reader is opened on demand after the page has hydrated.
  if (failed || (typeof navigator !== "undefined" && navigator.pdfViewerEnabled === false)) {
    return <div className="press-pdf-link">
      <p>Open the PDF in your browser or a PDF reader.</p>
      <a target="_blank" rel="noopener noreferrer" href={url}>Open PDF ↗</a>
    </div>;
  }
  return <iframe title="PDF viewer" src={url} onError={() => setFailed(true)} />;
}
