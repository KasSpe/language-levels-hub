import type { PhaseContentRow, SubgoalInfo, SubgoalStatus } from "@/hooks/useGrammarData";

/** Heeft deze fase zichtbare tabelinhoud (titel of bullets)? */
export const hasTableContent = (row?: PhaseContentRow): boolean =>
  !!row && (!!(row.title && row.title !== "—") || row.bullets.length > 0 || row.examples.length > 0);

/** Heeft deze fase iets om te tonen op de detailpagina? */
export const hasPhaseInfo = (row?: PhaseContentRow): boolean =>
  hasTableContent(row) || (!!row && row.subgoals.some((s) => s.status && s.status !== "niet"));

/**
 * Korte aanduiding voor een fase zonder tabelinhoud, in plaats van "—":
 * "impliciet" als het doel er alleen impliciet voorkomt, "niet meer apart" bij "/".
 */
export const emptyPhaseNote = (row?: PhaseContentRow): string | null => {
  if (!row || row.subgoals.length === 0) return null;
  const statuses = row.subgoals.map((s) => s.status);
  if (statuses.every((s) => s === "niet")) return "niet meer apart";
  if (row.subgoals.every((s) => s.aanbod === "impliciet" || s.status === "impliciet")) return "impliciet";
  return null;
};

/** Is het doel op dit niveau in alle fases "niet (meer) als apart doel"? */
export const isNotSeparateOnLevel = (rows: (PhaseContentRow | undefined)[]): boolean => {
  const subs = rows.flatMap((r) => r?.subgoals ?? []);
  return subs.length > 0 && subs.every((s) => s.status === "niet");
};

export const statusLabel: Record<SubgoalStatus, string> = {
  start: "🚩 Start",
  inoefening: "🔄 Inoefening",
  verdieping: "⬆ Verdieping",
  impliciet: "Impliciet",
  niet: "Niet meer apart",
};

export const statusClass: Record<SubgoalStatus, string> = {
  start: "bg-orange-100 text-orange-900 border-orange-200",
  inoefening: "bg-green-100 text-green-900 border-green-200",
  verdieping: "bg-blue-100 text-blue-900 border-blue-200",
  impliciet: "bg-muted text-muted-foreground border-border",
  niet: "bg-muted text-muted-foreground border-border",
};

/** Kleurcode per fase: oranje = nieuwe materie, groen = inoefenen, blauw = afronden. */
export const phaseColors = [
  { status: "start", dot: "bg-orange-500", label: "Nieuwe materie" },
  { status: "inoefening", dot: "bg-green-600", label: "Inoefenen" },
  { status: "verdieping", dot: "bg-blue-600", label: "Afronden" },
] as const;

export const subgoalTexts = (subs: SubgoalInfo[]): string[] =>
  subs.flatMap((s) => [s.subdoel ?? "", ...s.punten]).filter(Boolean);
