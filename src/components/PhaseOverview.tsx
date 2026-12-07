import { Link } from "react-router-dom";
import type { PhaseContentRow, PhaseKey, SubgoalInfo } from "@/hooks/useGrammarData";
import { HighlightText } from "@/components/SearchHighlight";
import { phaseColors, statusClass, statusLabel } from "@/lib/subgoals";

export interface PhaseEntry {
  key: PhaseKey;
  label: string;
  row?: PhaseContentRow;
}

const Badge = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium ${className}`}>{children}</span>
);

const Dot = ({ className, title }: { className: string; title: string }) => (
  <span className={`inline-block h-3 w-3 rounded-full ${className}`} title={title} aria-label={title} role="img" />
);

/** Gekleurde bolletjes voor de soorten aanbod in een fase. */
export const PhaseDots = ({ subs }: { subs: SubgoalInfo[] }) => {
  const present = phaseColors.filter((c) => subs.some((s) => s.status === c.status));
  if (present.length === 0) return null;
  return (
    <span className="inline-flex items-center gap-1 mr-2 align-middle">
      {present.map((c) => (
        <Dot key={c.status} className={c.dot} title={c.label} />
      ))}
    </span>
  );
};

const ColorLegend = () => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4 text-xs text-muted-foreground">
    {phaseColors.map((c) => (
      <span key={c.status} className="inline-flex items-center gap-1.5">
        <Dot className={c.dot} title={c.label} /> {c.label}
      </span>
    ))}
  </div>
);

const SubgoalLine = ({ s, tokens, wordListId }: { s: SubgoalInfo; tokens: string[]; wordListId?: string }) => (
  <li className="py-1">
    <div className="flex flex-wrap items-center gap-1.5">
      {s.subdoel && (
        <span className="font-medium text-foreground mr-1">
          <HighlightText text={s.subdoel} tokens={tokens} />
        </span>
      )}
      {s.status && (
        <Badge className={statusClass[s.status]}>
          {phaseColors.find((c) => c.status === s.status) && (
            <span className={`mr-1 inline-block h-2 w-2 rounded-full ${phaseColors.find((c) => c.status === s.status)!.dot}`} />
          )}
          {statusLabel[s.status]}
        </Badge>
      )}
      {s.aanbod === "impliciet" && s.status !== "impliciet" && (
        <Badge className="bg-background text-muted-foreground border-border">impliciet</Badge>
      )}
      {s.woordenlijst &&
        (wordListId ? (
          <Link to={`/woordenlijst/${wordListId}`} className="hover:opacity-80">
            <Badge className="bg-emerald-50 text-emerald-900 border-emerald-200 underline underline-offset-2">📋 woordenlijst</Badge>
          </Link>
        ) : (
          <Badge className="bg-emerald-50 text-emerald-900 border-emerald-200">📋 woordenlijst</Badge>
        ))}
    </div>
    {s.punten.length > 0 && (
      <ul className="list-disc pl-5 text-sm text-muted-foreground mt-1">
        {s.punten.map((p, i) => (
          <li key={i}>
            <HighlightText text={p} tokens={tokens} />
          </li>
        ))}
      </ul>
    )}
  </li>
);

/** Fases van één niveau, met per subdoel de status, het aanbod en de inhoud. */
export const PhaseOverview = ({
  title,
  phases,
  tokens,
  wordListId,
}: {
  title: string;
  phases: PhaseEntry[];
  tokens: string[];
  wordListId?: string;
}) => (
  <section className="mb-8 border border-border rounded-lg p-5 bg-muted/20">
    <h2 className="font-semibold mb-2">{title}</h2>
    {phases.some((p) => p.row?.subgoals.some((s) => phaseColors.some((c) => c.status === s.status))) && <ColorLegend />}
    <div className="space-y-5">
      {phases.map((p) => {
        const subs = p.row?.subgoals.filter((s) => s.status !== "niet") ?? [];
        return (
          <div key={p.key}>
            <div className="font-medium">
              <PhaseDots subs={subs} />
              <HighlightText text={p.label} tokens={tokens} />
            </div>
            {subs.length > 0 ? (
              <>
                {p.row?.title && p.row.title !== "—" && !/^(Start|Inoefening|Verdieping)\b/.test(p.row.title) && (
                  <div className="italic text-muted-foreground">
                    <HighlightText text={p.row.title} tokens={tokens} />
                  </div>
                )}
                <ul className="mt-1 divide-y divide-border/60">
                  {subs.map((s, i) => (
                    <SubgoalLine key={i} s={s} tokens={tokens} wordListId={wordListId} />
                  ))}
                </ul>
                {p.row && p.row.examples.length > 0 && (
                  <div className="mt-1 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground/80">Voorbeelden: </span>
                    {p.row.examples.map((ex, i) => (
                      <span key={i}>
                        {i > 0 && " · "}
                        <HighlightText text={ex} tokens={tokens} />
                      </span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {p.row?.title && p.row.title !== "—" && (
                  <div className="italic text-muted-foreground">
                    <HighlightText text={p.row.title} tokens={tokens} />
                  </div>
                )}
                {p.row && p.row.bullets.length > 0 && (
                  <ul className="list-disc pl-5 text-sm text-muted-foreground mt-1">
                    {p.row.bullets.map((b, i) => (
                      <li key={i}>
                        <HighlightText text={b} tokens={tokens} />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
    <details className="mt-5 text-sm text-muted-foreground">
      <summary className="cursor-pointer select-none hover:text-foreground">Wat betekenen de labels?</summary>
      <ul className="mt-2 space-y-1 pl-1">
        <li><strong>🚩 Start</strong> (oranje, nieuwe materie): eerste expliciete aanbod van dit (sub)doel in deze fase.</li>
        <li><strong>🔄 Inoefening</strong> (groen, inoefenen): verdere inoefening en automatisering van wat eerder geïntroduceerd is.</li>
        <li><strong>⬆ Verdieping</strong> (blauw, afronden): uitbreiding, complexere vormen of rijkere context.</li>
        <li><strong>Impliciet</strong>: de leerling komt het tegen, maar het wordt nog niet expliciet uitgelegd of geëvalueerd. Zonder dit label wordt het expliciet aangeboden.</li>
        <li><strong>📋 woordenlijst</strong>: bij dit subdoel hoort op dit niveau een (uitgebreide) woordenlijst.</li>
      </ul>
    </details>
  </section>
);

/** Opmerkingen bij een doel, uit de kolom "Opmerkingen / knelpunten" van de leerlijn. */
export const GoalRemarks = ({ remarks }: { remarks: { subdoel: string | null; tekst: string }[] }) =>
  remarks.length === 0 ? null : (
    <aside className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <div className="font-semibold mb-1">Opmerkingen bij de leerlijn</div>
      <ul className="list-disc pl-5 space-y-0.5">
        {remarks.map((r, i) => (
          <li key={i}>
            {r.subdoel && <span className="font-medium">{r.subdoel}: </span>}
            {r.tekst}
          </li>
        ))}
      </ul>
    </aside>
  );
