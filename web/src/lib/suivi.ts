import { useFiche } from "@/lib/memoire";

export const STATUTS = { etudier: "À étudier", preparer: "En préparation", postule: "Postulées", ecarte: "Écartées" };
export type Statut = keyof typeof STATUTS;
export type Suivi = Record<string, Statut>;

const VIDE: Suivi = {};

export function useSuivi() {
  const [suivi, enregistrer] = useFiche("suivi", VIDE);
  const noter = (id: string, statut: Statut) => enregistrer({ ...suivi, [id]: statut });
  return { suivi, noter };
}
