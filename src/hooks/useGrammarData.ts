import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

export type LevelKey = "ALFA" | "A1" | "A2" | "B1";
export type PhaseKey = "fase1" | "fase2" | "fase3";

export interface DomainRow {
  id: string;
  name: string;
  sort_order: number;
}

export interface GoalRow {
  id: string;
  domain_id: string;
  name: string;
  sort_order: number;
}

export interface PhaseContentRow {
  id: string;
  goal_id: string;
  level: LevelKey;
  phase: PhaseKey;
  title: string | null;
  bullets: string[];
  examples: string[];
  weight: number | null;
}

export interface OfferingContextRow {
  goal_id: string;
  level: LevelKey;
  explicit_contexts: string[];
  implicit_contexts: string[];
}

export const useGrammarData = () => {
  return useQuery({
    queryKey: ["grammar-data"],
    queryFn: async () => {
      const res = await apiGet<{
        domains: DomainRow[];
        goals: GoalRow[];
        phase_content: any[];
        offerings: any[];
      }>("/api/grammar");

      const phasesByKey = new Map<string, PhaseContentRow>();
      (res.phase_content ?? []).forEach((p: any) => {
        phasesByKey.set(`${p.goal_id}|${p.level}|${p.phase}`, {
          ...p,
          bullets: Array.isArray(p.bullets) ? p.bullets : [],
          examples: Array.isArray(p.examples) ? p.examples : [],
        });
      });

      const offeringsByKey = new Map<string, OfferingContextRow>();
      (res.offerings ?? []).forEach((d: any) => {
        offeringsByKey.set(`${d.goal_id}|${d.level}`, {
          goal_id: d.goal_id,
          level: d.level,
          explicit_contexts: Array.isArray(d.explicit_contexts) ? d.explicit_contexts : [],
          implicit_contexts: Array.isArray(d.implicit_contexts) ? d.implicit_contexts : [],
        });
      });

      return {
        domains: res.domains ?? [],
        goals: res.goals ?? [],
        phases: phasesByKey,
        offerings: offeringsByKey,
      };
    },
  });
};
