import { notFound } from "next/navigation";
import { KpiDetailPage } from "@/components/kpi/KpiDetailPage";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";

// Only the headline cards have a detail page; anything else is a 404 at build time.
export const dynamicParams = false;

export function generateStaticParams() {
  return KPI_CARDS.map((card) => ({ slug: card.slug }));
}

export default async function KpiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = KPI_CARDS.find((item) => item.slug === slug);
  if (!card) notFound();
  return <KpiDetailPage id={card.id} />;
}
