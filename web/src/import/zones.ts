import type { Ligne } from "@/import/lignes";
import { contenu } from "@/import/lignes";
import { estDate } from "@/import/motifs";
import type { Feuillet } from "@/import/pages";
import type { Forme } from "@/import/plume";

/** « hauteur » compte toutes les pages, lues à la suite. */
export type Format = { largeur: number; hauteur: number; page: number; feuillets: Feuillet[] };
/** Colonne latérale : du haut jusqu'au bas indiqués, séparée du reste à l'abscisse « limite ». */
export type Colonne = { cote: "gauche" | "droite"; limite: number; haut: number; bas: number; fond?: Forme };
export type Zones = { colonne: Colonne | null; tete: Ligne[]; corps: Ligne[]; cote: Ligne[]; suite: Ligne[] };

const LARGEURS = [0.12, 0.6];
const nombre = (lignes: Ligne[]) => lignes.reduce((somme, ligne) => somme + contenu(ligne).length, 0);

/** Fond de couleur haut et étroit posé le long d'un bord de la page. */
function chercherFond(formes: Forme[], { largeur, hauteur, page }: Format): Colonne | null {
  const [mince, large] = LARGEURS.map((part) => part * largeur);
  const bords = formes.filter(({ x, l, fond }) => fond && fond !== "#ffffff" && l > mince && l < large && (x < 0.08 * largeur || x + l > 0.92 * largeur));
  const groupes = Map.groupBy(bords, ({ x, l, fond }) => [Math.round(x / 4), Math.round(l / 4), fond].join());
  const hauteurs = [...groupes.values()].map((bandes) => {
    const [haut, bas] = [Math.min(...bandes.map(({ y }) => y)), Math.max(...bandes.map(({ y, h }) => y + h))];
    return { ...bandes[0], y: haut, h: bas - haut };
  });
  const fond = hauteurs.filter(({ h }) => h > 0.45 * page).sort((a, b) => b.l * b.h - a.l * a.h)[0];
  if (!fond) return null;
  const aGauche = fond.x + fond.l / 2 < largeur / 2;
  return { cote: aGauche ? "gauche" : "droite", limite: aGauche ? fond.x + fond.l : fond.x, haut: Math.max(0, fond.y), bas: hauteur, fond };
}

type Bande = { x: number; haut: number; bas: number };

/** Bandes blanches verticales qu'aucune ligne ne traverse, du haut au bas de la page. */
function* bandes(lignes: Ligne[], { largeur, hauteur }: Format): Generator<Bande> {
  for (let x = 0.2 * largeur; x < 0.8 * largeur; x += 3) {
    const traversees = lignes.filter((ligne) => ligne.x < x - 1 && ligne.fin > x + 1).map(({ y }) => y);
    const arrets = [0, ...traversees, hauteur];
    for (let rang = 1; rang < arrets.length; rang++) yield { x, haut: arrets[rang - 1], bas: arrets[rang] };
  }
}

function noter(lignes: Ligne[], { x, haut, bas }: Bande) {
  const dedans = lignes.filter(({ y }) => y > haut && y < bas);
  const [gauche, droite] = [dedans.filter(({ fin }) => fin <= x + 1), dedans.filter((ligne) => ligne.x >= x - 1)];
  const [peu, beaucoup] = [gauche, droite].sort((a, b) => nombre(a) - nombre(b));
  const dates = peu.filter((ligne) => estDate(contenu(ligne))).length;
  const serieux = peu.length > 4 && dates < peu.length * 0.4 && nombre(peu) > 0.15 * nombre(beaucoup);
  return serieux ? (bas - haut) * Math.min(peu.length, 12) : 0;
}

/** Couloir blanc entre deux colonnes de texte, quand aucune n'a de fond. */
function chercherCouloir(lignes: Ligne[], format: Format): Colonne | null {
  const notes = [...bandes(lignes, format)]
    .filter(({ haut, bas }) => bas - haut > 0.35 * format.page)
    .map((bande) => ({ ...bande, note: noter(lignes, bande) }))
    .filter(({ note }) => note > 0);
  const haute = Math.max(0, ...notes.map(({ note }) => note));
  const [choix] = notes.filter(({ note }) => note > 0.97 * haute);
  if (!choix) return null;
  const [debut, fin] = [Math.min(...lignes.map(({ x }) => x)), Math.max(...lignes.map((ligne) => ligne.fin))];
  const { x: limite, haut, bas } = choix;
  return { cote: limite - debut < fin - limite ? "gauche" : "droite", limite, haut: haut && haut + 1, bas };
}

/** Répartit les lignes entre l'en-tête pleine largeur, les deux colonnes et ce qui suit. */
export function repartir(lignes: Ligne[], formes: Forme[], format: Format): Zones {
  const colonne = chercherFond(formes, format) ?? chercherCouloir(lignes, format);
  if (!colonne) return { colonne, tete: [], corps: lignes, cote: [], suite: [] };
  const { haut, bas, limite, cote } = colonne;
  const aGauche = ({ x, fin }: Ligne) => (x + fin) / 2 < limite;
  const dedans = lignes.filter(({ y }) => y > haut && y < bas);
  return {
    colonne,
    tete: lignes.filter(({ y }) => y <= haut),
    corps: dedans.filter((ligne) => aGauche(ligne) !== (cote === "gauche")),
    cote: dedans.filter((ligne) => aGauche(ligne) === (cote === "gauche")),
    suite: lignes.filter(({ y }) => y >= bas),
  };
}
