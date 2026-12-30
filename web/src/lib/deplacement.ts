import type { CvDocument, Place, Section } from "@/lib/cv";
import type { Recette } from "@/lib/edition";
import { liberer, partager } from "@/lib/groupes";

export type Cible = { rubrique: string; bloc?: string };
/** Endroit visé : avant ou après une voisine, ou à côté d'elle. */
export type Depot = { dans: string; voisin: string; apres: boolean; cote?: boolean; x: number; y: number; l: number; h?: number };

const BORD = 0.2;
const contient = ({ left, right, top, bottom }: DOMRect, x: number, y: number) => x >= left && x <= right && y >= top && y <= bottom;

function zones(feuille: HTMLElement, { bloc }: Cible) {
  const selecteur = bloc ? "section[data-rubrique]" : "[data-zone]";
  return [...feuille.querySelectorAll<HTMLElement>(selecteur)].map((zone) => ({ dans: (bloc ? zone.dataset.rubrique : zone.dataset.zone) as string, zone }));
}

/** Près du bord d'une rubrique, propose de se placer à côté d'elle. */
function chercherACote(voisins: HTMLElement[], { rubrique }: Cible, dans: string, x: number, y: number): Depot | null {
  const voisine = voisins.find((section) => section.dataset.rubrique !== rubrique && contient(section.getBoundingClientRect(), x, y));
  if (!voisine || dans === "cote") return null;
  const { left, top, width, height } = voisine.getBoundingClientRect();
  const part = (x - left) / width;
  if (part > BORD && part < 1 - BORD) return null;
  const apres = part > 0.5;
  return { dans, voisin: voisine.dataset.rubrique as string, apres, cote: true, x: apres ? left + width : left - 4, y: top, l: 4, h: height };
}

export function chercherDepot(feuille: HTMLElement, cible: Cible, x: number, y: number): Depot | null {
  const trouvee = zones(feuille, cible).find(({ zone }) => contient(zone.getBoundingClientRect(), x, y));
  if (!trouvee) return null;
  const { dans, zone } = trouvee;
  const cle = cible.bloc ? "bloc" : "rubrique";
  const voisins = [...zone.querySelectorAll<HTMLElement>(cible.bloc ? "[data-bloc]" : "section[data-rubrique]")];
  const cote = !cible.bloc && chercherACote(voisins, cible, dans, x, y);
  if (cote) return cote;
  const suivant = voisins.find((voisin) => {
    const { top, height } = voisin.getBoundingClientRect();
    return top + height / 2 > y;
  });
  const repere = suivant ?? voisins.at(-1);
  const cadre = (repere ?? zone).getBoundingClientRect();
  return { dans, voisin: repere?.dataset[cle] ?? "", apres: !suivant, x: cadre.left, y: suivant ? cadre.top - 4 : cadre.bottom + 4, l: cadre.width };
}

function inserer<T extends { id: string }>(liste: T[], objet: T, { voisin, apres }: Depot) {
  const rang = liste.findIndex(({ id }) => id === voisin);
  liste.splice(rang < 0 ? liste.length : rang + Number(apres), 0, objet);
}

const extraire = <T extends { id: string }>(liste: T[], id: string) =>
  liste.splice(
    liste.findIndex((objet) => objet.id === id),
    1,
  )[0];

const PLACES: Record<string, Place> = { corps: "corps", cote: "cote", bande: "large" };

const deplacerRubrique = ({ sections }: CvDocument, id: string, depot: Depot) => {
  const deja = sections.find((section) => section.id === id) as Section;
  liberer(sections, deja);
  const section = extraire(sections, id);
  const voisine = sections.find((autre) => autre.id === depot.voisin);
  section.place = PLACES[depot.dans];
  if (depot.cote && voisine) partager(voisine, section);
  if (depot.cote && section.place === "large") for (const cotee of [section, voisine as Section]) cotee.place = "corps";
  inserer(sections, section, depot);
};

const deplacerBloc = ({ sections }: CvDocument, { rubrique, bloc = "" }: Cible, depot: Depot) => {
  const trouver = (cherche: string) => sections.find(({ id }) => id === cherche);
  const element = extraire(trouver(rubrique)?.elements ?? [], bloc);
  if (element) inserer(trouver(depot.dans)?.elements ?? [], element, depot);
};

export function deposer(cible: Cible, depot: Depot): Recette | null {
  if (depot.voisin === (cible.bloc ?? cible.rubrique)) return null;
  return (cv) => (cible.bloc ? deplacerBloc(cv, cible, depot) : deplacerRubrique(cv, cible.rubrique, depot));
}

const surCadre = (rubrique: string, agir: (cadre: NonNullable<Section["cadre"]>) => void): Recette =>
  function placer({ sections }) {
    const cadre = sections.find(({ id }) => id === rubrique)?.cadre;
    if (cadre) agir(cadre);
  };

export const glisser = (rubrique: string, dx: number, dy: number) =>
  surCadre(rubrique, (cadre) => {
    cadre.x = Math.min(100 - cadre.l / 2, Math.max(0, cadre.x + dx));
    cadre.y = Math.max(0, cadre.y + dy);
  });

export const etirer = (rubrique: string, dx: number) =>
  surCadre(rubrique, (cadre) => {
    cadre.l = Math.min(100 - cadre.x, Math.max(6, cadre.l + dx));
  });

const POINTS_PAR_PAGE = 5.9528;

/** Pousse un bloc de quelques points, pour les ajustements fins au clavier. */
export const pousser = ({ rubrique, bloc }: Cible, dx: number, dy: number): Recette =>
  function ajuster(cv) {
    const section = cv.sections.find(({ id }) => id === rubrique);
    if (section?.place === "libre" && !bloc) return glisser(rubrique, dx / POINTS_PAR_PAGE, dy / POINTS_PAR_PAGE)(cv);
    const objet = bloc ? section?.elements.find(({ id }) => id === bloc) : section;
    if (!objet) return;
    const place = objet.reglages?.bloc ?? {};
    objet.reglages = { ...objet.reglages, bloc: { ...place, dx: (place.dx ?? 0) + dx, dy: (place.dy ?? 0) + dy } };
  };
