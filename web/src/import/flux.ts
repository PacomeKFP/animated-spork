import type { Suivi } from "@/import/blocs";
import type { Cible } from "@/import/document";
import type { Pose } from "@/import/mesures";
import type { Section } from "@/lib/cv";

/** Un bloc empilé dans la page : le texte qui porte sa marge du haut, et la hauteur d'origine de sa première ligne. */
export type Bloc = { suivi: Suivi; sources: string[]; y: number };
/** Des piles posées côte à côte : ce qui suit commence sous la plus haute. */
export type Rangee = { piles: Noeud[][] };
export type Noeud = Bloc | Rangee;
export type Poses = Map<string, Pose>;

const arrondir = (valeur: number, pas = 100) => Math.round(valeur * pas) / pas;

/** Blocs d'une rubrique, rangée par rangée quand elle est en colonnes. */
export function empilerSection({ id, elements, colonnes = 1 }: Section, blocs: (champ: string) => Bloc[]): Noeud[] {
  const [titre, etapes] = [blocs(`${id}.titre`), elements.map((element) => blocs(`${id}.${element.id}.`))];
  if (colonnes < 2) return [...titre, ...etapes.flat()];
  const rangees = Array.from({ length: Math.ceil(etapes.length / colonnes) }, (_, rang) => etapes.slice(rang * colonnes, (rang + 1) * colonnes));
  return [...titre, ...rangees.map((piles) => ({ piles }))];
}

const hauteDe = ({ sources }: Bloc, poses: Poses) =>
  Math.min(...sources.flatMap((champ) => poses.get(champ)?.paragraphes.flatMap(({ rangs }) => rangs[0]?.y ?? []) ?? []));

const basDe = (noeuds: Noeud[], poses: Poses): number =>
  Math.max(
    ...noeuds.map((noeud) => ("piles" in noeud ? basDe(noeud.piles.flat(), poses) : Math.max(...noeud.sources.map((champ) => poses.get(champ)?.bas ?? 0)))),
  );

function caler({ suivi: { lettre }, ...bloc }: Bloc, poses: Poses, decale: number) {
  const manque = bloc.y - hauteDe({ suivi: { lettre } as Suivi, ...bloc }, poses) - decale;
  if (!Number.isFinite(manque)) return decale;
  lettre.avant = arrondir((lettre.avant ?? 0) + manque);
  return decale + manque;
}

function cotoyer({ piles }: Rangee, poses: Poses, depart: number) {
  const hauteurs = piles.filter(({ length }) => length).map((pile) => ({ bas: basDe(pile, poses), decale: descendre(pile, poses, depart) }));
  if (!hauteurs.length) return depart;
  return Math.max(...hauteurs.map(({ bas, decale }) => bas + decale)) - Math.max(...hauteurs.map(({ bas }) => bas));
}

/** Règle la marge du haut de chaque bloc pour que sa première ligne tombe à sa place d'origine. */
export function descendre(noeuds: Noeud[], poses: Poses, depart = 0): number {
  return noeuds.reduce((decale, noeud) => ("piles" in noeud ? cotoyer(noeud, poses, decale) : caler(noeud, poses, decale)), depart);
}

/**
 * Ramène chaque marge à celle de son rôle quand la différence ne se voit pas, sans laisser l'erreur s'accumuler.
 * En haut d'une page, la marge d'origine ne se voyait pas : c'est au moins celle du rôle.
 */
export function simplifier(noeuds: Noeud[], commune: (cible: Cible) => number, reprises: number[], depart = 0): number {
  return noeuds.reduce((reste, noeud) => {
    if ("piles" in noeud) return Math.max(...noeud.piles.map((pile) => simplifier(pile, commune, reprises, reste)));
    const { cible, lettre } = noeud.suivi;
    const voulue = (lettre.avant ?? 0) + reste;
    if (reprises.some((debut) => Math.abs(debut - noeud.y) < 1)) {
      lettre.avant = Math.max(commune(cible), arrondir(voulue, 10));
      return 0;
    }
    lettre.avant = Math.abs(voulue - commune(cible)) < 0.4 ? commune(cible) : arrondir(voulue, 10);
    return voulue - lettre.avant;
  }, depart);
}
