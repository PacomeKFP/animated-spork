import type { CvDocument } from "@/lib/cv";

export type Etat = CvDocument | null;
type Pile = { passe: Etat[]; futur: Etat[]; dernier: number };

const REGROUPEMENT = 800;
const PROFONDEUR = 60;
const VIDE: Pile = { passe: [], futur: [], dernier: 0 };
const piles = new Map<string, Pile>();

export const lirePile = (cle: string) => piles.get(cle) ?? VIDE;

export function consigner(cle: string, present: Etat) {
  const { passe, dernier } = lirePile(cle);
  const maintenant = Date.now();
  piles.set(cle, { passe: maintenant - dernier > REGROUPEMENT ? [...passe, present].slice(-PROFONDEUR) : passe, futur: [], dernier: maintenant });
}

export function voyager(cle: string, present: Etat, sens: "passe" | "futur") {
  const pile = lirePile(cle);
  const retour = sens === "passe" ? "futur" : "passe";
  piles.set(cle, { ...pile, [sens]: pile[sens].slice(0, -1), [retour]: [...pile[retour], present], dernier: 0 });
  return pile[sens][pile[sens].length - 1];
}
