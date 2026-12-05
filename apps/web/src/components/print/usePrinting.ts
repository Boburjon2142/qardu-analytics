"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

/**
 * True while the browser is preparing a printout (the print button, Ctrl+P or the browser menu).
 * `flushSync` puts the print-only content in the DOM before the page is captured.
 */
export function usePrinting(): boolean {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const start = () => flushSync(() => setPrinting(true));
    const stop = () => setPrinting(false);
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", stop);
    return () => {
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", stop);
    };
  }, []);
  return printing;
}
