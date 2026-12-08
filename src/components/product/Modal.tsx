"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useRef } from "react";
import { CloseIcon } from "@/components/brand/Icons";
import { lockScroll } from "@/components/motion/MotionRoot";

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const returnTo = useRef<Element | null>(null);
  useEffect(() => {
    lockScroll(open);
    if (open) {
      returnTo.current = document.activeElement;
      ref.current?.focus();
    } else if (returnTo.current instanceof HTMLElement) returnTo.current.focus();
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" onKeyDown={(e) => e.key === "Escape" && onClose()}>
          <m.div className="absolute inset-0 bg-black/75" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden="true" />
          <m.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`relative max-h-[90dvh] w-full overflow-y-auto border border-graphite bg-charcoal p-6 outline-none sm:p-10 ${wide ? "sm:max-w-5xl" : "sm:max-w-2xl"}`}
            data-lenis-prevent
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mb-8 flex items-center justify-between">
              <h2 className="display text-sm">{title}</h2>
              <button type="button" onClick={onClose} className="p-2" aria-label="Close">
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            {children}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
