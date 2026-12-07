import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { apiGet } from "@/lib/api";

interface WordListSummary {
  id: string;
  goal_id: string;
  level: string;
  title: string;
  word_count: number;
}

const WordLists = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["word-lists"],
    queryFn: () => apiGet<WordListSummary[]>("/api/word-lists"),
  });

  const byLevel = new Map<string, WordListSummary[]>();
  (data ?? []).forEach((w) => byLevel.set(w.level, [...(byLevel.get(w.level) ?? []), w]));

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-1 mb-4 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Terug naar overzicht
        </Link>
        <h1 className="text-3xl font-bold mb-6">Woordenlijsten</h1>
        {isLoading && <div className="text-muted-foreground">Laden…</div>}
        {[...byLevel.entries()].map(([level, lists]) => (
          <section key={level} className="mb-6">
            <h2 className="text-lg font-semibold mb-2">{level}</h2>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {lists.map((w) => (
                <li key={w.id}>
                  <Link to={`/woordenlijst/${w.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-muted/40">
                    <span>📋 {w.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {w.word_count > 0 ? `${w.word_count} woorden` : "nog leeg"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

export default WordLists;
