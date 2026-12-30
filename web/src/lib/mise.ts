import { createContext, useContext } from "react";
import type { Lettre, Role } from "@/lib/lettre";
import { BASE, type Style } from "@/lib/styles";

export const Mise = createContext<Style>(BASE);

/** Le réglage d'un bloc passe avant celui de la colonne, qui passe avant celui du CV. */
export const lettreDe = ({ roles }: Style, role: Role, cote = false, reglage?: Lettre): Lettre => ({
  ...roles?.[role],
  ...(cote && roles?.[`cote.${role}`]),
  ...reglage,
});

export function useMise(cote = false) {
  const style = useContext(Mise);
  return { style, lettre: (role: Role, reglage?: Lettre) => lettreDe(style, role, cote, reglage) };
}
