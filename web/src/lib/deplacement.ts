import type { CvDocument, Place } from "@/lib/cv";
import type { Recette } from "@/lib/edition";

export type Cible = { rubrique: string; bloc?: string };
export type Depot = { dans: string; avant: string; x: number; y: number; l: number };

const COLONNES: Record<string, string> = { corps: ".corps", cote: "aside" };
const contient = ({ left, right, top, bottom }: DOMRect, x: number, y: number) => x >= left && x <= right && y >= top && y <= bottom;

function zones(feuille: HTMLElement, { bloc }: Cible) {
  if (!bloc) return Object.entries(COLONNES).map(([dans, selecteur]) => ({ dans, zone: feuille.querySelector(selecteur) as HTMLElement }));
  return [...feuille.querySelectorAll<HTMLElement>("section[data-rubrique]")].map((zone) => ({ dans: zone.dataset.rubrique as string, zone }));
}

export function chercherDepot(feuille: HTMLElement, cible: Cible, x: number, y: number): Depot | null {
  const trouvee = zones(feuille, cible).find(({ zone }) => contient(zone.getBoundingClientRect(), x, y));
  if (!trouvee) return null;
  const { dans, zone } = trouvee;
  const cle = cible.bloc ? "bloc" : "rubrique";
  const voisins = [...zone.querySelectorAll<HTMLElement>(`[data-${cle}]`)];
  const suivant = voisins.find((voisin) => {
    const { top, height } = voisin.getBoundingClientRect();
    return top + height / 2 > y;
  });
  const cadre = (suivant ?? voisins.at(-1) ?? zone).getBoundingClientRect();
  return { dans, avant: suivant?.dataset[cle] ?? "", x: cadre.left, y: suivant ? cadre.top - 4 : cadre.bottom + 4, l: cadre.width };
}

function inserer<T extends { id: string }>(liste: T[], objet: T, avant: string) {
  const rang = liste.findIndex(({ id }) => id === avant);
  liste.splice(rang < 0 ? liste.length : rang, 0, objet);
}

const extraire = <T extends { id: string }>(liste: T[], id: string) =>
  liste.splice(
    liste.findIndex((objet) => objet.id === id),
    1,
  )[0];

const deplacerRubrique = ({ sections }: CvDocument, id: string, { dans, avant }: Depot) => {
  const section = extraire(sections, id);
  section.place = dans as Place;
  inserer(sections, section, avant);
};

const deplacerBloc = ({ sections }: CvDocument, { rubrique, bloc = "" }: Cible, { dans, avant }: Depot) => {
  const trouver = (cherche: string) => sections.find(({ id }) => id === cherche);
  const element = extraire(trouver(rubrique)?.elements ?? [], bloc);
  if (element) inserer(trouver(dans)?.elements ?? [], element, avant);
};

export function deposer(cible: Cible, depot: Depot): Recette | null {
  if (depot.avant && depot.avant === (cible.bloc ?? cible.rubrique)) return null;
  return (cv) => (cible.bloc ? deplacerBloc(cv, cible, depot) : deplacerRubrique(cv, cible.rubrique, depot));
}

export const glisser = (rubrique: string, dx: number, dy: number): Recette =>
  function placer({ sections }) {
    const cadre = sections.find(({ id }) => id === rubrique)?.cadre;
    if (!cadre) return;
    cadre.x = Math.min(100 - cadre.l / 2, Math.max(0, cadre.x + dx));
    cadre.y = Math.max(0, cadre.y + dy);
  };
