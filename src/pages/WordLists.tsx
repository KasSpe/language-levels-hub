import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { apiGet } from "@/lib/api";
import { levels } from "@/data/phaseLabels";

export interface WordListSummary {
  id: string;
  goal_id: string;
  goal_name: string;
  level: string;
  title: string;
  word_count: number;
}

/** Overzicht van alle woordenlijsten: per onderwerp een rij, per niveau een kolom. */
const WordLists = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["word-lists"],
    queryFn: () => apiGet<WordListSummary[]>("/api/word-lists"),
  });

  const topics: { goalId: string; name: string; byLevel: Map<string, WordListSummary> }[] = [];
  (data ?? []).forEach((w) => {
    let t = topics.find((x) => x.goalId === w.goal_id);
    if (!t) {
      t = { goalId: w.goal_id, name: w.goal_name, byLevel: new Map() };
      topics.push(t);
    }
    t.byLevel.set(w.level, w);
  });

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-1 mb-4 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Terug naar overzicht
        </Link>
        <h1 className="text-3xl font-bold mb-2">Woordenlijsten</h1>
        <p className="mb-6 text-sm text-muted-foreground">Per onderwerp de woordenlijsten op de niveaus waar de leerlijn er een vraagt.</p>
        {isLoading && <div className="text-muted-foreground">Laden…</div>}
        {topics.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold">Onderwerp</th>
                  {levels.map((l) => (
                    <th key={l} className="px-4 py-2 text-left font-semibold">{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topics.map((t) => (
                  <tr key={t.goalId}>
                    <td className="px-4 py-2.5 font-medium">
                      <Link to={`/doel/${t.goalId}`} className="hover:underline">{t.name}</Link>
                    </td>
                    {levels.map((l) => {
                      const w = t.byLevel.get(l);
                      return (
                        <td key={l} className="px-4 py-2.5">
                          {w ? (
                            <Link to={`/woordenlijst/${w.id}`} className="inline-flex flex-col hover:underline">
                              <span>📋 {l}</span>
                              <span className="text-xs text-muted-foreground">
                                {w.word_count > 0 ? `${w.word_count} woorden` : "nog leeg"}
                              </span>
                            </Link>
                          ) : (
                            <span className="text-muted-foreground/60">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default WordLists;
