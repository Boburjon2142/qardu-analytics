"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { CalendarDays } from "lucide-react";
import { useT } from "@/i18n/LanguageProvider";

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

/** Greeting over the university building, as on the statistics panel's home page. */
export function WelcomeBanner() {
  const t = useT();
  // Set after mount: the page is prerendered, so a date written on the server would be stale.
  const [today, setToday] = useState<{ day: number; month: number; year: number } | null>(null);

  useEffect(() => {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tashkent",
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }).formatToParts(new Date());
    const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
    setToday({ day: part("day"), month: part("month"), year: part("year") });
  }, []);

  return (
    <header className="relative isolate overflow-hidden rounded-[20px] bg-[#17205F] text-white shadow-[0_18px_40px_-22px_rgba(13,22,103,.75)] ring-1 ring-inset ring-white/10">
      <Image
        src="/assets/banner-university.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-[center_26%]"
      />
      {/* Dark behind the words, clear over the building. On a phone the words cover the whole width. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[#0D1667]/70 sm:bg-transparent sm:bg-[linear-gradient(90deg,rgba(13,22,103,.97)_0%,rgba(13,22,103,.9)_26%,rgba(13,22,103,.35)_44%,rgba(13,22,103,0)_58%,rgba(13,22,103,0)_80%,rgba(13,22,103,.45)_100%)]"
      />
      <span aria-hidden="true" className="absolute -left-16 -top-24 -z-10 h-64 w-64 rounded-full bg-[#4F63D8]/40 blur-3xl" />
      <div className="flex min-h-[132px] flex-col justify-center gap-1.5 px-5 py-3 sm:px-8">
        {/* In the corner on wider screens, so the greeting stays low enough for the cards below. */}
        <p className="min-h-7 sm:absolute sm:right-4 sm:top-3">
          {today && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D1667]/70 px-3 py-1 text-xs font-semibold ring-1 ring-inset ring-white/20 backdrop-blur-sm">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {t("{day}-{month}, {year}", { ...today, month: t(MONTHS[today.month - 1]) })}
            </span>
          )}
        </p>
        <h2 className="text-2xl font-extrabold tracking-tight drop-shadow sm:text-[30px] sm:leading-9">
          {t("Xush kelibsiz")}
        </h2>
        <span aria-hidden="true" className="h-1 w-14 rounded-full bg-[#FF6A13]" />
        <p className="max-w-md text-sm leading-5 text-white/90">
          {t("Universitetning asosiy ko'rsatkichlari. Batafsil ko'rish uchun kartani bosing.")}
        </p>
      </div>
    </header>
  );
}
