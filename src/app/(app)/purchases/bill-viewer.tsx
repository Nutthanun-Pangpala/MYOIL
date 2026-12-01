"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type BillPhoto = { id: string; title: string; detail: string };

const OPEN = "myoil:bill-photo";
const src = (id: string) => `/api/purchase-photo/${id}`;

/**
 * The row's "ดูรูปบิล": a small picture of the bill. A plain click opens it large on this page (BillViewer);
 * Ctrl/⌘-click or the middle button still opens the picture in a new tab, like the link it used to be.
 */
export function BillThumb({ id }: { id: string }) {
  return (
    <a
      href={src(id)}
      target="_blank"
      rel="noreferrer"
      title="กดเพื่อดูรูปบิล"
      className="ml-2 inline-flex min-h-11 items-center gap-2 align-middle text-earth underline"
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(OPEN, { detail: id }));
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(id)} alt="" loading="lazy" className="h-10 w-10 rounded-control border border-line bg-page object-cover" />
      ดูรูปบิล
    </a>
  );
}

/** one window for the whole page: the bill large, ← → (or the arrow keys) to the other bills of the month, Esc closes */
export function BillViewer({ bills }: { bills: BillPhoto[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);

  const show = useCallback((i: number | null) => {
    setAt(i);
    setZoom(false);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const i = bills.findIndex((b) => b.id === (e as CustomEvent<string>).detail);
      if (i >= 0) show(i);
    };
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, [bills, show]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (at !== null && !d.open) d.showModal();
    if (at === null && d.open) d.close();
  }, [at]);

  const bill = at !== null ? bills[at] : null;
  const prev = at !== null && at > 0 ? at - 1 : null;
  const next = at !== null && at < bills.length - 1 ? at + 1 : null;

  return (
    <dialog
      ref={ref}
      aria-label="รูปบิลซื้อ"
      onClose={() => show(null)}
      onClick={(e) => e.target === ref.current && show(null)} // a click on the dimmed page closes it
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" && prev !== null) show(prev);
        if (e.key === "ArrowRight" && next !== null) show(next);
      }}
      className="confirm m-auto h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[1100px] rounded-card border-0 bg-card p-0 text-ink shadow-[0_24px_60px_rgb(33_26_21/0.4)]"
    >
      {bill && (
        <section aria-label="รูปบิลซื้อ" className="flex h-full flex-col">
          <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-semibold leading-snug">{bill.title}</h2>
              <p className="text-sm text-muted">{bill.detail}</p>
            </div>
            {bills.length > 1 && (
              <span className="text-sm text-muted">
                {at! + 1} / {bills.length}
              </span>
            )}
            <a href={src(bill.id)} target="_blank" rel="noreferrer" className="text-sm text-earth underline">
              เปิดในแท็บใหม่
            </a>
            <button type="button" onClick={() => show(null)} aria-label="ปิดรูปบิล" className="flex h-11 w-11 items-center justify-center rounded-control text-2xl leading-none hover:bg-page" autoFocus>
              ×
            </button>
          </header>

          <div className="relative min-h-0 flex-1 bg-page">
            <div className={`h-full ${zoom ? "overflow-auto" : "flex items-center justify-center overflow-hidden"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={bill.id}
                src={src(bill.id)}
                alt={`รูปบิล ${bill.title}`}
                onClick={() => setZoom((z) => !z)}
                title={zoom ? "กดเพื่อย่อให้พอดีจอ" : "กดเพื่อขยาย"}
                className={zoom ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain"}
              />
            </div>
            {prev !== null && (
              <button type="button" onClick={() => show(prev)} aria-label="บิลก่อนหน้า" className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-card text-2xl shadow-md hover:bg-page">
                ‹
              </button>
            )}
            {next !== null && (
              <button type="button" onClick={() => show(next)} aria-label="บิลถัดไป" className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-card text-2xl shadow-md hover:bg-page">
                ›
              </button>
            )}
          </div>
          <p className="border-t border-line px-5 py-2 text-[13px] text-muted">กดที่รูปเพื่อขยาย · ปุ่มลูกศร ← → ดูบิลอื่นของเดือนนี้ · Esc ปิด</p>
        </section>
      )}
    </dialog>
  );
}
