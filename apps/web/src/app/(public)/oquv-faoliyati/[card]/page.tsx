import { notFound } from "next/navigation";
import { EducationCardPage } from "@/components/education/EducationCardPage";
import { EDUCATION_CARD_SLUGS } from "@/features/education/cardPages";

// Only the four headline cards have a page; anything else is a 404 at build time.
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(EDUCATION_CARD_SLUGS).map((card) => ({ card }));
}

export default async function CardPage({ params }: { params: Promise<{ card: string }> }) {
  const { card } = await params;
  const id = Object.keys(EDUCATION_CARD_SLUGS).find((key) => EDUCATION_CARD_SLUGS[key] === card);
  if (!id) notFound();
  return <EducationCardPage id={id} />;
}
