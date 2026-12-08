"use client";

import { m } from "framer-motion";
import { useEffect, useState } from "react";

// Client-only flag: becomes true after the first page has mounted in the browser.
let hasMounted = false;

/**
 * Dark wipe with a silver line between pages. Skipped on the first load (and on the
 * server) so the first page paints immediately; it clears the screen in under half a second.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const [animate] = useState(() => typeof window !== "undefined" && hasMounted);
  useEffect(() => {
    hasMounted = true;
  }, []);
  return (
    <>
      {animate && (
        <m.div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[90] origin-right bg-ink rtl:origin-left"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="absolute inset-y-0 start-0 w-px bg-gradient-to-b from-transparent via-silver to-transparent" />
        </m.div>
      )}
      {children}
    </>
  );
}
