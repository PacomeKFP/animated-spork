import { useFiche } from "@/lib/memoire";
import type { Theme } from "@/lib/styles";

export const MES_THEMES = "Mes thèmes";
export type Collection = { themes: Theme[]; garder: (theme: Theme) => void; retirer: (cle: string) => void; intitule: string };

const AUCUN: Theme[] = [];

export const ranger = (liste: Theme[], theme: Theme) =>
  liste.some(({ cle }) => cle === theme.cle) ? liste.map((ancien) => (ancien.cle === theme.cle ? theme : ancien)) : [theme, ...liste];

export function useMesThemes(partages: Theme[]): Collection {
  const [miens, enregistrer] = useFiche("themes", AUCUN);
  return {
    themes: [...miens, ...partages.map((theme) => ({ ...theme, genre: "Partagés" }))],
    garder: (theme) => enregistrer(ranger(miens, theme)),
    retirer: (cle) => enregistrer(miens.filter((theme) => theme.cle !== cle)),
    intitule: "Enregistrer ce thème",
  };
}
