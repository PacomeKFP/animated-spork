import type { ReactNode } from "react";

export type Option = { cle: string; nom: string; detail?: string; icone?: ReactNode };

export const enOptions = (choix: Record<string, string | { nom: string }>): Option[] =>
  Object.entries(choix).map(([cle, valeur]) => ({ cle, nom: typeof valeur === "string" ? valeur : valeur.nom }));
