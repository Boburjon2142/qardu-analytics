"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/i18n/LanguageProvider";

/**
 * The public site has no sign-in yet, so "Kirish" only says so. It deliberately has no
 * credential fields: nothing would receive them.
 */
export function LoginDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The only control takes the focus and keeps it; the opener gets it back on exit.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key === "Tab") event.preventDefault();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus?.();
    };
  }, []);

  // The sidebar is transformed, which would trap a fixed overlay inside it.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-sm rounded-2xl bg-white p-5 text-slate-900 shadow-2xl"
      >
        <h2 id={titleId} className="text-lg font-bold">
          {t("Kirish")}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {t("Shaxsiy kabinet hali ishga tushirilmagan.")}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-brand-navy text-sm font-semibold text-white transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
        >
          {t("Yopish")}
        </button>
      </div>
    </div>,
    document.body
  );
}
