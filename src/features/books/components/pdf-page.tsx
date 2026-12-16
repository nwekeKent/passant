import { useEffect, useRef, useState } from 'react';

import './pdf-page.css';

import type { OpenPdf } from '@/lib/pdf/open';

type PdfPageProps = {
  pdf: OpenPdf;
  page: number;
  /** 1 fits the width. */
  zoom: number;
};

/** One page of a PDF as printed, with its text selectable. */
export function PdfPage({ pdf, page, zoom }: PdfPageProps) {
  const frame = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [state, setState] = useState<{
    page: number;
    problem?: 'no-text' | 'failed';
  }>();

  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setAvailable(Math.floor(entry.contentRect.width)),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  const width = Math.round(available * zoom);
  useEffect(() => {
    if (!width) return;
    // Drawn aside and swapped in when finished, so the page doesn't flash.
    const canvas = document.createElement('canvas');
    canvas.className = 'block size-full';
    canvas.setAttribute('aria-hidden', 'true');
    const text = document.createElement('div');
    text.className = 'pdf-text';
    let outdated = false;
    const drawn = pdf.draw(page, width, canvas, text);
    Promise.all([drawn.done, pdf.pageRatio(page)]).then(
      ([{ hasText }, ratio]) => {
        if (outdated || !sheet.current) return;
        sheet.current.style.width = `${width}px`;
        sheet.current.style.height = `${Math.round(width * ratio)}px`;
        sheet.current.replaceChildren(canvas, text);
        setState({ page, problem: hasText ? undefined : 'no-text' });
      },
      () => {
        if (!outdated) setState({ page, problem: 'failed' });
      },
    );
    return () => {
      outdated = true;
      drawn.cancel();
    };
  }, [pdf, page, width]);

  const problem = state?.page === page ? state.problem : undefined;
  return (
    <div ref={frame} className="flex flex-col gap-3">
      {problem && (
        <p className="rounded-md border border-line bg-card px-3 py-2 text-dim">
          {problem === 'failed'
            ? "This page couldn't be drawn."
            : 'This page has no text to select: it’s a picture or a blank page.'}
        </p>
      )}
      <div className="overflow-x-auto">
        <div
          ref={sheet}
          role="group"
          aria-label={`Page ${page}`}
          aria-busy={state?.page !== page}
          className="relative mx-auto min-h-40 shadow-board"
        />
      </div>
    </div>
  );
}
