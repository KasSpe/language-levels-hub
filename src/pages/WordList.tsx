import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { toast } from "sonner";
import { apiGet, apiPut } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import type { WordListSummary } from "./WordLists";
import { levels } from "@/data/phaseLabels";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface WordListData {
  id: string;
  goal_id: string;
  level: string;
  title: string;
  intro: string | null;
  scope: string[];
  words: string[];
  updated_at: string;
}

const EditDialog = ({ open, onOpenChange, list }: { open: boolean; onOpenChange: (o: boolean) => void; list: WordListData }) => {
  const qc = useQueryClient();
  const [title, setTitle] = useState(list.title);
  const [intro, setIntro] = useState(list.intro ?? "");
  const [words, setWords] = useState(list.words.join("\n"));

  useEffect(() => {
    if (open) {
      setTitle(list.title);
      setIntro(list.intro ?? "");
      setWords(list.words.join("\n"));
    }
  }, [open, list]);

  const mutation = useMutation({
    mutationFn: () =>
      apiPut<WordListData>(`/api/admin/word-lists/${encodeURIComponent(list.id)}`, {
        title: title.trim(),
        intro: intro.trim() || null,
        words: words.split("\n").map((w) => w.trim()).filter(Boolean),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["word-list", list.id] });
      qc.invalidateQueries({ queryKey: ["word-lists"] });
      qc.invalidateQueries({ queryKey: ["grammar-data"] });
      toast.success("Woordenlijst opgeslagen");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Woordenlijst bewerken</DialogTitle>
          <DialogDescription>Eén woord of uitdrukking per regel. Lege regels worden genegeerd.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="wl-title">Titel</Label>
            <Input id="wl-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wl-intro">Korte toelichting (optioneel)</Label>
            <Textarea id="wl-intro" rows={2} value={intro} onChange={(e) => setIntro(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wl-words">Woorden</Label>
            <Textarea id="wl-words" rows={14} value={words} onChange={(e) => setWords(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuleren
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !title.trim()}>
            Opslaan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const WordList = () => {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const [editing, setEditing] = useState(false);
  const { data: list, isLoading, error } = useQuery({
    queryKey: ["word-list", id],
    queryFn: () => apiGet<WordListData>(`/api/word-lists/${encodeURIComponent(id!)}`),
    enabled: !!id,
  });

  const { data: allLists } = useQuery({
    queryKey: ["word-lists"],
    queryFn: () => apiGet<WordListSummary[]>("/api/word-lists"),
  });
  const siblings = (allLists ?? []).filter((w) => list && w.goal_id === list.goal_id);

  if (isLoading) return <div className="p-8 text-muted-foreground">Laden…</div>;
  if (error || !list) {
    return (
      <div className="p-8 space-y-4">
        <p>Deze woordenlijst bestaat niet.</p>
        <Link to="/woordenlijsten" className="underline">Naar alle woordenlijsten</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4 text-sm text-muted-foreground">
          <Link to={`/doel/${list.goal_id}/${list.level}`} className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Terug naar het doel ({list.level})
          </Link>
          <Link to="/woordenlijsten" className="hover:text-foreground">Alle woordenlijsten</Link>
        </div>

        <div className="flex items-start justify-between gap-4 mb-2">
          <h1 className="text-3xl font-bold">📋 {list.title}</h1>
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4 mr-1" /> Bewerken
            </Button>
          )}
        </div>
        {siblings.length > 1 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Niveau:</span>
            {levels.map((l) => {
              const w = siblings.find((s) => s.level === l);
              if (!w) return null;
              return (
                <Button key={l} asChild size="sm" variant={l === list.level ? "default" : "outline"}>
                  <Link to={`/woordenlijst/${w.id}`}>{l}</Link>
                </Button>
              );
            })}
          </div>
        )}
        {list.intro && <p className="mb-6 text-muted-foreground whitespace-pre-line">{list.intro}</p>}

        {list.scope.length > 0 && (
          <section className="mb-6 rounded-lg border border-border bg-muted/20 p-4 text-sm">
            <div className="font-medium mb-1">Volgens de leerlijn</div>
            <ul className="list-disc pl-5 text-muted-foreground space-y-0.5">
              {list.scope.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </section>
        )}

        {list.words.length > 0 ? (
          <ul className="columns-2 md:columns-3 gap-6 text-base">
            {list.words.map((w, i) => (
              <li key={i} className="py-1 break-inside-avoid border-b border-border/50">
                {w}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-dashed border-border p-5 text-muted-foreground italic">
            Deze woordenlijst wordt nog aangevuld.
          </div>
        )}
      </div>
      {isAdmin && <EditDialog open={editing} onOpenChange={setEditing} list={list} />}
    </div>
  );
};

export default WordList;
