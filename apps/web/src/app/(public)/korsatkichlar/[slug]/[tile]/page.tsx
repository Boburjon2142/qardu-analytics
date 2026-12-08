import { notFound } from "next/navigation";
import { KpiTilePage } from "@/components/kpi/KpiTilePage";
import { KPI_CARDS } from "@/features/dashboard/kpiCards";
import { TILE_SLUGS } from "@/features/kpi/tiles";

// Only the tiles of the headline cards have a page; anything else is a 404 at build time.
export const dynamicParams = false;

export function generateStaticParams() {
  return KPI_CARDS.flatMap((card) => TILE_SLUGS[card.id].map((tile) => ({ slug: card.slug, tile })));
}

export default async function TilePage({ params }: { params: Promise<{ slug: string; tile: string }> }) {
  const { slug, tile } = await params;
  const card = KPI_CARDS.find((item) => item.slug === slug);
  if (!card || !TILE_SLUGS[card.id].includes(tile)) notFound();
  return <KpiTilePage id={card.id} slug={tile} />;
}
