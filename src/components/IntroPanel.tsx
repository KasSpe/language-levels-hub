import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

const STORAGE_KEY = "intro-dichtgeklapt";

const readCollapsed = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

/** Korte uitleg bovenaan de overzichtstabel. Wie ze dichtklapt, ziet ze de volgende keer ook dicht. */
const IntroPanel = () => {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // geen opslag beschikbaar: dan onthouden we het gewoon niet
    }
  };

  return (
    <section className="mb-4 rounded-lg border border-border bg-muted/20">
      <button
        onClick={toggle}
        aria-expanded={!collapsed}
        className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-medium text-foreground hover:bg-muted/40 rounded-lg"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        Hoe lees je deze tabel?
      </button>
      {!collapsed && (
        <div className="px-4 pb-4 pt-1 text-sm text-muted-foreground space-y-2 max-w-4xl">
          <p>
            Per grammaticaal doel zie je wat er aan bod komt op elk niveau (ALFA, A1, A2, B1). Klik op een niveau in de
            kop van de tabel om alleen dat niveau te bekijken.
          </p>
          <p>
            Elk niveau heeft drie fases: <strong className="text-foreground">fase 1</strong> legt de basis,{" "}
            <strong className="text-foreground">fase 2</strong> versterkt en breidt die uit, en{" "}
            <strong className="text-foreground">fase 3</strong> vormt de overgang naar het volgende niveau.
          </p>
          <p>
            Per fase staat of iets nieuw is (<em>Start</em>), verder ingeoefend wordt (<em>Inoefening</em>) of verdiept
            wordt (<em>Verdieping</em>). <em>Impliciet</em> betekent dat leerlingen het tegenkomen zonder dat het al
            expliciet uitgelegd wordt.
          </p>
          <p>
            Via <strong className="text-foreground">Meer uitleg</strong> vind je per doel de uitleg, voorbeelden,
            oefeningen en de opbouw per subdoel.
          </p>
        </div>
      )}
    </section>
  );
};

export default IntroPanel;
