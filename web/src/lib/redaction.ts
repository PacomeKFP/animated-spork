import { createContext } from "react";
import type { Modifier } from "@/lib/edition";

export type Repere = { bloc: string; rang: number; fin?: boolean };
export const Redaction = createContext<Modifier | null>(null);

let attendu: Repere | null = null;

export const viser = (repere: Repere | null) => {
  attendu = repere;
};

export function reprendre(zone: HTMLElement, { bloc, rang }: Repere) {
  if (attendu?.bloc !== bloc || attendu.rang !== rang) return;
  const { fin } = attendu;
  attendu = null;
  zone.focus();
  const selection = getSelection();
  selection?.selectAllChildren(zone);
  if (fin) selection?.collapseToEnd();
  else selection?.collapseToStart();
}
