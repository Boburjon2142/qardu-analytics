import React from "react";
import { SampleDataNotice } from "@/components/layout/SampleDataNotice";
import { BarList, Card, Donut, PrintHeader } from "@/components/print/PrintReport";
import type { ActivityView } from "@/features/activity/types";
import type { FactGroup } from "@/features/overview/facts";
import { useT } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/lib/formatters";

/** Paper version of an activity page. */
export function ActivityPrintReport({
  title,
  view,
  facts,
  periodLabel,
}: {
  title: string;
  view: ActivityView;
  facts?: FactGroup;
  periodLabel: string;
}) {
  const t = useT();
  return (
    <div className="print-report hidden space-y-2.5 text-slate-900 print:block">
      <PrintHeader title={title} periodLabel={periodLabel} />
      <SampleDataNotice className="rounded-md border px-2 py-1 !text-[10px]" />

      <div className="grid grid-cols-4 gap-2.5">
        {view.cards.map((card) => (
          <section key={card.id} className="rounded-lg border border-slate-300 p-2.5">
            <h2 className="text-[10px] font-bold uppercase text-slate-600">{card.title}</h2>
            <p className="text-2xl font-extrabold leading-tight tabular-nums">
              {formatNumber(card.value)}{" "}
              <span className="text-xs font-semibold text-slate-400">{card.unit}</span>
            </p>
            <p className="text-[9px] font-semibold text-[#2F7561]">{card.note}</p>
            <dl className="mt-1 border-t border-slate-200 pt-1 text-[9.5px]">
              {card.subMetrics.map((metric) => (
                <div key={metric.label} className="flex justify-between gap-1">
                  <dt className="text-slate-500">{metric.label}</dt>
                  <dd className="font-semibold tabular-nums">{metric.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {view.sections
          .flatMap((section) => section.charts)
          .map((chart) => (
            <Card key={chart.title} title={chart.title} unit={chart.unit}>
              {chart.type === "donut" ? (
                <Donut items={chart.items} centerLabel="Jami" />
              ) : (
                <BarList items={chart.items} color={chart.color ?? "#3E5BA1"} />
              )}
            </Card>
          ))}
      </div>

      {facts && (
        <Card title={facts.title}>
          <dl className="grid grid-cols-3 gap-2 text-[9.5px]">
            {facts.items.map((item) => (
              <div key={item.label} className="flex justify-between gap-1">
                <dt className="text-slate-500">{t(item.label)}</dt>
                <dd className="whitespace-nowrap font-semibold tabular-nums">
                  {item.value ? `${item.value} ${item.unit ? t(item.unit) : ""}` : "—"}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      )}
    </div>
  );
}
