import React from "react";
import Image from "next/image";
import { useT } from "@/i18n/LanguageProvider";
import { SampleDataNotice } from "@/components/layout/SampleDataNotice";
import { KPI_CARDS, buildDormSupplySegments } from "@/features/dashboard/kpiCards";
import type { DashboardDataset } from "@/features/dashboard/types";
import { buildOverviewCharts, buildSectionSummaries, headlineNote } from "@/features/overview/view";
import { formatNumber, formatPercentage } from "@/lib/formatters";

/**
 * Paper version of the dashboard. Built from plain HTML and fixed-viewBox SVG on purpose:
 * the on-screen charts are measured in JavaScript at screen width and cannot reflow reliably
 * to a sheet of paper.
 */

const PALETTE = [
  "#3E5BA1",
  "#5C61A2",
  "#5099AC",
  "#539883",
  "#C59752",
  "#B56989",
  "#7D6EAC",
  "#509A95",
  "#BE7C52",
  "#7075B0",
  "#6387BC",
  "#609ABA",
];

interface Item {
  id: string;
  name: string;
  count: number;
  percentage?: number;
  color?: string;
}

function withShares(items: Item[]) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  return {
    total,
    rows: items.map((item, i) => ({
      ...item,
      color: item.color ?? PALETTE[i % PALETTE.length],
      fraction: total > 0 ? item.count / total : 0,
      percentage: item.percentage ?? (total > 0 ? (item.count / total) * 100 : 0),
    })),
  };
}

export function Card({ title, unit, children }: { title: string; unit?: string; children: React.ReactNode }) {
  const t = useT();
  return (
    <section className="break-inside-avoid rounded-lg border border-slate-300 p-2.5">
      <h2 className="mb-1.5 text-[11px] font-bold text-slate-900">
        {t(title)}
        {unit && <span className="ml-1 font-medium text-slate-500">({t(unit)})</span>}
      </h2>
      {children}
    </section>
  );
}

export function Donut({
  items,
  centerLabel,
  centerValue,
  columns = 1,
  stacked = false,
}: {
  items: Item[];
  centerLabel: string;
  centerValue?: string;
  columns?: 1 | 2;
  stacked?: boolean;
}) {
  const t = useT();
  const { total, rows } = withShares(items);
  let offset = 0;

  return (
    <div className={stacked ? "flex flex-col items-center gap-2" : "flex items-center gap-4"}>
      <svg viewBox="0 0 120 120" className="h-[108px] w-[108px] shrink-0" aria-hidden="true">
        <g transform="rotate(-90 60 60)">
          {rows.map((row) => {
            const length = row.fraction * 100;
            const start = offset;
            offset += length;
            return (
              <circle
                key={row.id}
                cx="60"
                cy="60"
                r="46"
                fill="none"
                stroke={row.color}
                strokeWidth="18"
                pathLength={100}
                strokeDasharray={`${Math.max(length - 0.6, 0.4)} 100`}
                strokeDashoffset={-start}
              />
            );
          })}
        </g>
        <text x="60" y="54" textAnchor="middle" fontSize="7" fill="#64748B">
          {t(centerLabel)}
        </text>
        <text x="60" y="70" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0F172A">
          {centerValue ?? formatNumber(total)}
        </text>
      </svg>

      <ul
        className={
          columns === 2 ? "grid flex-1 grid-cols-2 gap-x-5" : stacked ? "w-full" : "flex-1"
        }
      >
        {rows.map((row) => (
          <li key={row.id} className="flex items-start gap-1.5 py-[1.5px] text-[9.5px] leading-tight">
            <span
              className="mt-[1px] h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: row.color }}
            />
            <span className="flex-1 text-slate-700">{row.name}</span>
            <span className="whitespace-nowrap font-semibold tabular-nums text-slate-900">
              {formatNumber(row.count)}
            </span>
            <span className="w-8 shrink-0 text-right tabular-nums text-slate-500">
              {formatPercentage(row.percentage)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="h-2 w-full rounded-sm bg-slate-100">
      <div
        className="h-full rounded-sm"
        style={{ width: `${max > 0 ? (value / max) * 100 : 0}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function BarList({
  items,
  color,
  wideLabels = false,
}: {
  items: Item[];
  color: string;
  wideLabels?: boolean;
}) {
  const max = Math.max(0, ...items.map((item) => item.count));
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li
          key={item.id}
          className={`grid items-center gap-2 text-[9.5px] ${
            wideLabels ? "grid-cols-[110px_1fr_40px]" : "grid-cols-[64px_1fr_40px]"
          }`}
        >
          <span className="text-slate-700">{item.name}</span>
          <Bar value={item.count} max={max} color={color} />
          <span className="text-right font-semibold tabular-nums">{formatNumber(item.count)}</span>
        </li>
      ))}
    </ul>
  );
}

function Table({ head, rows }: { head: string[]; rows: { id: string; cells: React.ReactNode[] }[] }) {
  const t = useT();
  return (
    <table className="w-full border-collapse text-[9.5px] leading-tight">
      <thead>
        <tr className="border-b border-slate-300 text-slate-500">
          {head.map((label, i) => (
            <th key={label} className={`py-1 font-semibold ${i === 0 ? "text-left" : "text-right"}`}>
              {label && t(label)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className="break-inside-avoid border-b border-slate-100">
            {row.cells.map((cell, i) => (
              <td key={i} className={`py-[2.5px] ${i === 0 ? "text-left" : "text-right tabular-nums"}`}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrintHeader({ title, periodLabel }: { title: string; periodLabel: string }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3 border-b-2 border-primary pb-2">
      <Image src={`/assets/logo-${t("oz")}-dark-text.svg`} alt="" width={72} height={42} className="h-[42px] w-[72px] object-contain" priority />
      <div>
        <h1 className="text-lg font-bold leading-tight">{t(title)}</h1>
        <p className="text-[10px] text-slate-500">
          {t("Qarshi davlat universiteti")} · {periodLabel}
        </p>
      </div>
    </div>
  );
}

interface PrintReportProps {
  data: DashboardDataset;
  periodLabel: string;
  isSampleData: boolean;
}

export function PrintReport({ data, periodLabel, isSampleData }: PrintReportProps) {
  const t = useT();
  const { kpi, students, infrastructure, teachersAndResearch } = data;
  const facultyTeachers = [...teachersAndResearch.byFaculty].sort(
    (a, b) => b.teacherCount - a.teacherCount
  );
  const maxTeachers = facultyTeachers[0]?.teacherCount ?? 0;
  const overview = buildOverviewCharts(data.period, t);
  const sections = buildSectionSummaries(data.period, t);

  return (
    <div className="print-report hidden space-y-2.5 text-slate-900 print:block">
      <PrintHeader title="Universitet statistikasi" periodLabel={periodLabel} />

      {isSampleData && <SampleDataNotice className="rounded-md border px-2 py-1 !text-[10px]" />}

      <div className="grid grid-cols-3 gap-2.5">
        {KPI_CARDS.map((card) => (
          <section key={card.id} className="rounded-lg border border-slate-300 p-2.5">
            <h2 className="text-[10px] font-bold uppercase text-slate-600">{t(card.title)}</h2>
            <p className="text-2xl font-extrabold leading-tight tabular-nums">
              {formatNumber(kpi[card.valueKey])}{" "}
              <span className="text-xs font-semibold text-slate-400">{t(card.unit)}</span>
            </p>
            <p className="text-[9px] font-semibold text-[#2F7561]">{headlineNote(card, data.period, t)}</p>
            <dl className="mt-1 border-t border-slate-200 pt-1 text-[9.5px]">
              {card.subMetrics.map((metric) => (
                <div key={metric.label} className="flex justify-between">
                  <dt className="text-slate-500">{t(metric.label)}</dt>
                  <dd className="font-semibold tabular-nums">{t(metric.value)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {sections.map((section) => (
          <section key={section.id} className="rounded-lg border border-slate-300 p-2.5">
            <h2 className="text-[10px] font-bold text-slate-900">{section.title}</h2>
            <dl className="mt-1 text-[9.5px]">
              {section.rows.map((row) => (
                <div key={row.label} className="flex justify-between gap-1">
                  <dt className="text-slate-500">{row.label}</dt>
                  <dd className="whitespace-nowrap font-semibold tabular-nums">
                    {row.value} {row.unit}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {overview.trends.map((chart) => (
          <Card key={chart.title} title={chart.title} unit={chart.unit}>
            <BarList items={chart.items} color={chart.color ?? "#3E5BA1"} />
          </Card>
        ))}
      </div>

      <Card title="Talabalar soni fakultetlar kesimida" unit="nafar">
        <Donut items={students.byFaculty} centerLabel="Jami talaba" columns={2} />
      </Card>

      <div className="grid grid-cols-2 gap-2.5">
        <Card title="Ta'lim darajasi kesimida" unit="nafar">
          <Donut items={students.byLevel} centerLabel="Jami talaba" />
        </Card>
        <Card title="Yotoqxona bilan ta'minlanganlik" unit="nafar">
          <Donut
            items={buildDormSupplySegments(students.dormitorySupply).map((s) => ({
              ...s,
              name: t(s.name),
            }))}
            centerLabel="Ta'minlangan"
            centerValue={formatPercentage(students.dormitorySupply.providedRate)}
          />
        </Card>
        <Card title="Ta'lim turi kesimida" unit="nafar">
          <BarList items={students.byType} color="#3E5BA1" />
        </Card>
        <Card title="Kurslar kesimida" unit="nafar">
          <BarList items={students.byCourse} color="#5C61A2" />
        </Card>
        <Card title="Universitet binolari va sig'imi" unit="o'rin">
          <Table
            head={["Bino", "Loyiha sig'imi", "Haqiqiy bandlik"]}
            rows={infrastructure.buildings.map((b) => ({
              id: b.id,
              cells: [b.name, formatNumber(b.capacity), formatNumber(b.occupancy)],
            }))}
          />
        </Card>
        <Card title="Yotoqxona sig'imi" unit="o'rin">
          <Table
            head={["Turar joy", "Jami", "Band", "Bo'sh"]}
            rows={infrastructure.dormitories.map((d) => ({
              id: d.id,
              cells: [
                d.name,
                formatNumber(d.totalCapacity),
                formatNumber(d.occupiedSpots),
                formatNumber(d.vacantSpots),
              ],
            }))}
          />
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {overview.portrait.map((chart) => (
          <Card key={chart.title} title={chart.title} unit={chart.unit}>
            <Donut items={chart.items} centerLabel="Jami" stacked />
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {overview.geography.map((chart) => (
          <Card key={chart.title} title={chart.title} unit={chart.unit}>
            <BarList items={chart.items} color={chart.color ?? "#539883"} wideLabels />
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Card title="Ilmiy unvonlar" unit="nafar">
          <Donut items={teachersAndResearch.byTitle} centerLabel="O'qituvchi" stacked />
        </Card>
        <Card title="Ilmiy darajalar" unit="nafar">
          <Donut items={teachersAndResearch.byDegree} centerLabel="O'qituvchi" stacked />
        </Card>
        <Card title="Ilmiy nashrlar" unit="ta">
          <Donut
            items={teachersAndResearch.publications.map((p) => ({ ...p, name: p.category }))}
            centerLabel="Jami nashrlar"
            stacked
          />
        </Card>
      </div>

      <Card title="O'qituvchilar soni fakultetlar bo'yicha" unit="nafar">
        <Table
          head={["Fakultet", "", "Jami", "Fan doktori", "Falsafa doktori"]}
          rows={facultyTeachers.map((f) => ({
            id: f.id,
            cells: [
              f.facultyName,
              <div key="bar" className="ml-auto w-40">
                <Bar value={f.teacherCount} max={maxTeachers} color="#5C61A2" />
              </div>,
              formatNumber(f.teacherCount),
              formatNumber(f.dscCount),
              formatNumber(f.phdCount),
            ],
          }))}
        />
      </Card>
    </div>
  );
}
