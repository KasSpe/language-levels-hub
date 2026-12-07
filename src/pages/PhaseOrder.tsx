import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, GripVertical, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGrammarData, type LevelKey, type PhaseKey } from "@/hooks/useGrammarData";
import { useAuth } from "@/hooks/useAuth";
import { apiGet, apiPut } from "@/lib/api";
import { getShortPhaseLabel, levels } from "@/data/phaseLabels";
import { hasTableContent } from "@/lib/subgoals";
import { PhaseDots } from "@/components/PhaseOverview";

// ---------- gegevens ----------

interface Step {
  id: string;
  title: string | null;
  contexts: string[];
  items: string[]; // "goalId|fase1"
}

interface Item {
  id: string;
  goalId: string;
  goalName: string;
  phase: PhaseKey;
  title: string | null;
  bullets: string[];
}

const POOL = "pool";
const NEW_STEP = "new-step";
const newId = () => Math.random().toString(36).slice(2, 10);
const phaseOrder: Record<PhaseKey, number> = { fase1: 1, fase2: 2, fase3: 3 };

const phaseClasses: Record<PhaseKey, string> = {
  fase1: "border-l-green-300",
  fase2: "border-l-green-500",
  fase3: "border-l-green-700",
};

// ---------- onderdelen ----------

interface ItemViewProps {
  item: Item;
  subgoalsDots?: React.ReactNode;
  invalid?: boolean;
  handle?: React.ReactNode;
}

/** Weergave van één doel-fase (zonder sleeplogica). */
const ItemView = ({ item, subgoalsDots, invalid, handle }: ItemViewProps) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      className={`flex items-start gap-2 rounded-md border border-l-4 bg-background px-2 py-1.5 text-sm shadow-sm ${
        invalid ? "border-red-400 border-l-red-500 bg-red-50" : phaseClasses[item.phase]
      }`}
    >
      {handle}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-1.5">
          <span className="font-medium">{item.goalName}</span>
          <span className="text-muted-foreground">· {getShortPhaseLabel(item.phase)}</span>
          {subgoalsDots}
          {item.title && item.title !== "—" && <span className="italic text-muted-foreground">{item.title}</span>}
          {invalid && <span className="text-xs font-semibold uppercase text-red-700">eerdere fase komt later</span>}
        </div>
        {item.bullets.length > 0 && (
          <button onClick={() => setOpen(!open)} className="mt-0.5 inline-flex items-center text-xs text-muted-foreground hover:text-foreground print:hidden">
            {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />} inhoud
          </button>
        )}
        {open && (
          <ul className="list-disc pl-5 text-xs text-muted-foreground">
            {item.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

/** Versleepbare doel-fase. */
const ItemCard = ({ draggable, ...props }: ItemViewProps & { draggable: boolean }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.item.id,
    disabled: !draggable,
  });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}>
      <ItemView
        {...props}
        handle={
          draggable ? (
            <button
              {...attributes}
              {...listeners}
              className="mt-0.5 rounded p-0.5 text-muted-foreground hover:bg-muted cursor-grab active:cursor-grabbing print:hidden"
              aria-label={`Verplaats ${props.item.goalName} ${getShortPhaseLabel(props.item.phase)}`}
            >
              <GripVertical className="h-4 w-4" />
            </button>
          ) : undefined
        }
      />
    </div>
  );
};

const DropZone = ({ id, children, className }: { id: string; children: React.ReactNode; className: string }) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`${className} ${isOver ? "ring-2 ring-primary/50" : ""}`}>
      {children}
    </div>
  );
};

const ContextEditor = ({
  contexts,
  suggestions,
  editable,
  onChange,
}: {
  contexts: string[];
  suggestions: string[];
  editable: boolean;
  onChange: (c: string[]) => void;
}) => {
  const [value, setValue] = useState("");
  const add = (c: string) => {
    const t = c.trim();
    if (t && !contexts.includes(t)) onChange([...contexts, t]);
    setValue("");
  };
  const open = suggestions.filter((s) => !contexts.includes(s));
  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">Contexten:</span>
        {contexts.length === 0 && !editable && <span className="text-xs italic text-muted-foreground">nog geen</span>}
        {contexts.map((c) => (
          <span key={c} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-950">
            {c}
            {editable && (
              <button onClick={() => onChange(contexts.filter((x) => x !== c))} aria-label={`Verwijder context ${c}`}>
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
        {editable && (
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(value);
              }
            }}
            onBlur={() => value.trim() && add(value)}
            placeholder="+ context (Enter)"
            className="h-7 w-48 text-xs"
          />
        )}
      </div>
      {editable && open.length > 0 && (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-muted-foreground">Suggesties uit de doelen:</span>
          {open.slice(0, 8).map((s) => (
            <button
              key={s}
              onClick={() => add(s)}
              className="rounded-full border border-dashed border-amber-300 px-2 py-0.5 text-[11px] text-amber-900 hover:bg-amber-50"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------- pagina ----------

const PhaseOrder = () => {
  const { data, isLoading, error } = useGrammarData();
  const { isAdmin } = useAuth();
  const [level, setLevel] = useState<LevelKey>("A1");
  const [steps, setSteps] = useState<Step[]>([]);
  const [loadedLevel, setLoadedLevel] = useState<LevelKey | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [poolFilter, setPoolFilter] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = useRef(false);

  const pathQuery = useQuery({
    queryKey: ["learning-path", level],
    queryFn: () => apiGet<{ steps: Step[]; updated_at: string | null }>(`/api/learning-paths/${level}`),
  });

  // Alle doel-fases met inhoud op dit niveau.
  const items = useMemo(() => {
    const map = new Map<string, Item>();
    if (!data) return map;
    data.goals.forEach((g) =>
      (["fase1", "fase2", "fase3"] as PhaseKey[]).forEach((p) => {
        const row = data.phases.get(`${g.id}|${level}|${p}`);
        if (!hasTableContent(row)) return;
        const id = `${g.id}|${p}`;
        map.set(id, { id, goalId: g.id, goalName: g.name, phase: p, title: row!.title, bullets: row!.bullets });
      }),
    );
    return map;
  }, [data, level]);

  // Opgeslagen leerlijn laden (en onderdelen die niet meer bestaan weglaten).
  useEffect(() => {
    if (!pathQuery.data || !data) return;
    setSteps(
      pathQuery.data.steps.map((s) => ({ ...s, items: s.items.filter((i) => items.has(i)) })),
    );
    setLoadedLevel(level);
    dirty.current = false;
    setSaveState("idle");
  }, [pathQuery.data, data, items, level]);

  // Automatisch opslaan (beheerders), kort na de laatste wijziging.
  useEffect(() => {
    if (!isAdmin || !dirty.current || loadedLevel !== level) return;
    setSaveState("saving");
    const t = setTimeout(() => {
      apiPut(`/api/admin/learning-paths/${level}`, { steps })
        .then(() => {
          dirty.current = false;
          setSaveState("saved");
        })
        .catch((e: Error) => {
          setSaveState("error");
          toast.error(`Opslaan mislukt: ${e.message}`);
        });
    }, 700);
    return () => clearTimeout(t);
  }, [steps, isAdmin, level, loadedLevel]);

  const update = (fn: (prev: Step[]) => Step[]) => {
    dirty.current = true;
    setSteps(fn);
  };

  const planned = useMemo(() => new Set(steps.flatMap((s) => s.items)), [steps]);
  const pool = useMemo(() => [...items.keys()].filter((id) => !planned.has(id)), [items, planned]);
  const visiblePool = useMemo(() => {
    const q = poolFilter.trim().toLowerCase();
    if (!q) return pool;
    return pool.filter((id) => {
      const it = items.get(id)!;
      return `${it.goalName} ${it.title ?? ""} ${it.bullets.join(" ")}`.toLowerCase().includes(q);
    });
  }, [pool, poolFilter, items]);

  // Ongeldig: een eerdere fase van hetzelfde doel staat in een latere stap.
  const invalid = useMemo(() => {
    const stepOf = new Map<string, number>();
    steps.forEach((s, i) => s.items.forEach((it) => stepOf.set(it, i)));
    const bad = new Set<string>();
    stepOf.forEach((idx, it) => {
      const [goal, phase] = it.split("|") as [string, PhaseKey];
      (["fase1", "fase2", "fase3"] as PhaseKey[])
        .filter((p) => phaseOrder[p] < phaseOrder[phase])
        .forEach((p) => {
          const other = stepOf.get(`${goal}|${p}`);
          if (other !== undefined && other > idx) bad.add(it);
        });
    });
    return bad;
  }, [steps]);

  const suggestionsFor = (step: Step) => {
    const out: string[] = [];
    new Set(step.items.map((i) => i.split("|")[0])).forEach((g) => {
      const o = data?.offerings.get(`${g}|${level}`);
      if (o) out.push(...o.explicit_contexts, ...o.implicit_contexts);
    });
    return [...new Set(out)];
  };

  // ---------- slepen ----------

  const containerOf = (id: string): string | null => {
    if (id === POOL || id === NEW_STEP || steps.some((s) => s.id === id)) return id;
    const s = steps.find((st) => st.items.includes(id));
    if (s) return s.id;
    return pool.includes(id) ? POOL : null;
  };

  const moveItem = (itemId: string, to: string, overId?: string) => {
    update((prev) => {
      let next = prev.map((s) => ({ ...s, items: s.items.filter((i) => i !== itemId) }));
      if (to === NEW_STEP) {
        next = [...next, { id: newId(), title: null, contexts: [], items: [itemId] }];
      } else if (to !== POOL) {
        next = next.map((s) => {
          if (s.id !== to) return s;
          const at = overId ? s.items.indexOf(overId) : -1;
          const items = [...s.items];
          items.splice(at < 0 ? items.length : at, 0, itemId);
          return { ...s, items };
        });
      }
      return next;
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragStart = (e: DragStartEvent) => setActiveId(String(e.active.id));

  const onDragOver = (e: DragOverEvent) => {
    const { active, over } = e;
    if (!over) return;
    const from = containerOf(String(active.id));
    const to = containerOf(String(over.id));
    if (!from || !to || from === to || to === NEW_STEP) return;
    moveItem(String(active.id), to, String(over.id));
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const id = String(active.id);
    const to = containerOf(String(over.id));
    if (to === NEW_STEP) {
      moveItem(id, NEW_STEP);
      return;
    }
    const from = containerOf(id);
    if (from && from === to && from !== POOL && id !== String(over.id)) {
      update((prev) =>
        prev.map((s) =>
          s.id === from ? { ...s, items: arrayMove(s.items, s.items.indexOf(id), s.items.indexOf(String(over.id))) } : s,
        ),
      );
    }
  };

  const moveStep = (idx: number, dir: -1 | 1) =>
    update((prev) => {
      const j = idx + dir;
      if (j < 0 || j >= prev.length) return prev;
      return arrayMove(prev, idx, j);
    });

  const dotsFor = (it: Item) => {
    const row = data?.phases.get(`${it.goalId}|${level}|${it.phase}`);
    return row ? <PhaseDots subs={row.subgoals} /> : null;
  };

  const ready = !isLoading && !pathQuery.isLoading && loadedLevel === level;
  const editable = isAdmin;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <h1 className="text-3xl font-bold text-foreground">Leerlijn opbouwen</h1>
        <Button asChild variant="outline" size="sm">
          <Link to="/">Terug naar overzicht</Link>
        </Button>
      </div>

      <p className="mb-4 max-w-3xl text-sm text-muted-foreground print:hidden">
        Zet de fases van de doelen in de volgorde waarin je ze behandelt. Sleep onderdelen in dezelfde stap om ze samen te
        behandelen, of naar "Nieuwe stap" om een stap toe te voegen. Per stap kun je contexten toevoegen.
        {!editable && " Log in als beheerder om de leerlijn aan te passen."}
      </p>

      <div className="mb-6 flex flex-wrap items-center gap-2 print:hidden">
        <span className="mr-2 text-sm text-muted-foreground">Niveau:</span>
        {levels.map((l) => (
          <Button key={l} variant={level === l ? "default" : "outline"} size="sm" onClick={() => setLevel(l)}>
            {l}
          </Button>
        ))}
        <div className="ml-auto flex items-center gap-3">
          {editable && (
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {saveState === "saving" && "Opslaan…"}
              {saveState === "saved" && "Opgeslagen"}
              {saveState === "error" && <span className="text-destructive">Niet opgeslagen</span>}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            Afdrukken
          </Button>
        </div>
      </div>

      {(isLoading || pathQuery.isLoading) && <div className="text-muted-foreground">Laden…</div>}
      {(error || pathQuery.error) && <div className="text-destructive">Fout bij laden van de gegevens.</div>}

      {ready && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Stappen */}
            <div className="flex flex-col gap-3">
              <h2 className="hidden text-xl font-bold print:block">Leerlijn {level}</h2>
              {steps.length === 0 && !editable && (
                <div className="rounded-lg border border-dashed p-5 italic text-muted-foreground">
                  Voor {level} is nog geen leerlijn opgebouwd.
                </div>
              )}
              {steps.map((step, idx) => (
                <DropZone key={step.id} id={step.id} className="rounded-lg border border-border bg-muted/20 p-3 print:break-inside-avoid">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                      {idx + 1}
                    </span>
                    {editable ? (
                      <Input
                        value={step.title ?? ""}
                        placeholder={`Stap ${idx + 1} (optioneel: thema of periode)`}
                        onChange={(e) =>
                          update((prev) => prev.map((s) => (s.id === step.id ? { ...s, title: e.target.value || null } : s)))
                        }
                        className="h-8 flex-1 text-sm font-medium"
                      />
                    ) : (
                      <span className="flex-1 font-medium">{step.title || `Stap ${idx + 1}`}</span>
                    )}
                    {editable && (
                      <div className="flex shrink-0 print:hidden">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveStep(idx, -1)} disabled={idx === 0} aria-label="Stap omhoog">
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveStep(idx, 1)} disabled={idx === steps.length - 1} aria-label="Stap omlaag">
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => update((prev) => prev.filter((s) => s.id !== step.id))}
                          aria-label="Stap verwijderen (onderdelen gaan terug naar de lijst)"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <SortableContext items={step.items} strategy={verticalListSortingStrategy}>
                    <div className="flex min-h-[2.5rem] flex-col gap-1.5">
                      {step.items.map((id) => {
                        const it = items.get(id);
                        return it ? <ItemCard key={id} item={it} subgoalsDots={dotsFor(it)} invalid={invalid.has(id)} draggable={editable} /> : null;
                      })}
                      {step.items.length === 0 && (
                        <div className="rounded border border-dashed p-2 text-center text-xs text-muted-foreground">Sleep onderdelen hierheen</div>
                      )}
                    </div>
                  </SortableContext>
                  <ContextEditor
                    contexts={step.contexts}
                    suggestions={suggestionsFor(step)}
                    editable={editable}
                    onChange={(c) => update((prev) => prev.map((s) => (s.id === step.id ? { ...s, contexts: c } : s)))}
                  />
                </DropZone>
              ))}
              {editable && (
                <DropZone id={NEW_STEP} className="rounded-lg border-2 border-dashed border-border p-4 text-center text-sm text-muted-foreground print:hidden">
                  <div className="flex flex-col items-center gap-2">
                    <span>Sleep een onderdeel hierheen voor een nieuwe stap</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => update((prev) => [...prev, { id: newId(), title: null, contexts: [], items: [] }])}
                    >
                      <Plus className="mr-1 h-4 w-4" /> Lege stap toevoegen
                    </Button>
                  </div>
                </DropZone>
              )}
            </div>

            {/* Nog in te plannen */}
            <div className="print:hidden">
              <div className="sticky top-4">
                <DropZone id={POOL} className="rounded-lg border border-border p-3">
                  <div className="mb-2 flex items-baseline justify-between">
                    <h2 className="font-semibold">Nog in te plannen</h2>
                    <span className="text-xs text-muted-foreground">
                      {pool.length} van {items.size}
                    </span>
                  </div>
                  <Input value={poolFilter} onChange={(e) => setPoolFilter(e.target.value)} placeholder="Zoeken…" className="mb-2 h-8 text-sm" />
                  <SortableContext items={visiblePool} strategy={verticalListSortingStrategy}>
                    <div className="flex max-h-[70vh] flex-col gap-1.5 overflow-y-auto pr-1">
                      {visiblePool.map((id) => (
                        <ItemCard key={id} item={items.get(id)!} subgoalsDots={dotsFor(items.get(id)!)} draggable={editable} />
                      ))}
                      {pool.length === 0 && <div className="text-xs italic text-muted-foreground">Alles is ingepland.</div>}
                    </div>
                  </SortableContext>
                </DropZone>
              </div>
            </div>
          </div>
          <DragOverlay>
            {activeId && items.get(activeId) ? (
              <ItemView item={items.get(activeId)!} subgoalsDots={dotsFor(items.get(activeId)!)} />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
};

export default PhaseOrder;
