import { createContext, useContext } from "react";
import type { Modifier } from "@/lib/edition";
import { choisir } from "@/lib/selection";

export type Repere = { champ: string; debut: number; fin?: number };
export const Redaction = createContext<Modifier | null>(null);

export const useRedige = () => useContext(Redaction) !== null;

let attendu: Repere | null = null;

/** Retient où remettre le curseur une fois la page redessinée. */
export const viser = (repere: Repere | null) => {
  attendu = repere;
};

export function reprendre(zone: HTMLElement, champ: string) {
  if (attendu?.champ !== champ) return;
  const { debut, fin = debut } = attendu;
  attendu = null;
  zone.focus();
  choisir(zone, { debut, fin });
}
