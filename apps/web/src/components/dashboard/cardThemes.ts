/**
 * Soft section themes for chart cards: a lighter version of the KPI card look
 * (tinted gradient, accent top bar, tinted border and unit chip).
 * Text colors keep >= 4.5:1 contrast on the tinted backgrounds.
 */
export type CardAccent = "blue" | "green" | "indigo";

export interface CardTheme {
  /** Gradient background + tinted border + accent top bar. */
  surface: string;
  /** Unit chip next to the title. */
  chip: string;
  /** Shadow tint on hover. */
  hover: string;
}

/** Same look as the statistics panel's cards: white, light border, indigo icon tile. */
const PANEL_SURFACE = "border-[#E5E7EE] bg-white";
const PANEL_CHIP = "bg-[#3A4FC4] text-white";
const PANEL_HOVER = "hover:border-[#C9CDDB]";

export const CARD_THEMES: Record<CardAccent, CardTheme> = {
  blue: {
    surface: PANEL_SURFACE,
    chip: PANEL_CHIP,
    hover: PANEL_HOVER,
  },
  green: {
    surface: PANEL_SURFACE,
    chip: PANEL_CHIP,
    hover: PANEL_HOVER,
  },
  indigo: {
    surface: PANEL_SURFACE,
    chip: PANEL_CHIP,
    hover: PANEL_HOVER,
  },
};
