import type { Etape } from "@/import/etapes";
import { contenu, type Ligne } from "@/import/lignes";
import { estDate } from "@/import/motifs";

const memeHauteur = (une: Ligne, autre: Ligne) => Math.abs(une.y - autre.y) < 0.35 * une.taille;

const longueur = (lignes: Ligne[]) => lignes.reduce((somme, ligne) => somme + contenu(ligne).length, 0) / Math.max(1, lignes.length);

/** Abscisse du texte quand des dates ou de courtes étiquettes occupent une colonne à sa gauche. */
export function chercherMarge(lignes: Ligne[]): number | undefined {
  const droites = lignes.filter((ligne) => !estDate(contenu(ligne)) && lignes.some((autre) => autre.x < ligne.x - 20 && memeHauteur(autre, ligne)));
  const [marge] = droites.map(({ x }) => x).sort((a, b) => a - b);
  if (marge === undefined) return undefined;
  const [avant, apres] = [lignes.filter(({ fin }) => fin < marge - 2), lignes.filter(({ x }) => x > marge - 3)];
  const liees = avant.filter((ligne) => apres.some((autre) => memeHauteur(ligne, autre)));
  const courtes =
    avant.every((ligne) => contenu(ligne).length < 28) && (avant.every((ligne) => estDate(contenu(ligne))) || longueur(apres) > 1.6 * longueur(avant));
  return avant.length + apres.length === lignes.length && liees.length >= 0.7 * avant.length && courtes ? marge : undefined;
}

/** Bord gauche d'une ligne, puce comprise. */
const bordDe = ({ x, puce }: Ligne) => (puce ? puce.x - puce.taille / 2 : x);

/** Abscisses où commencent les colonnes d'une rubrique dont les textes sont côte à côte sur plusieurs rangées. */
export function chercherColonnes(lignes: Ligne[]): number[] {
  const textes = lignes.filter((ligne) => !estDate(contenu(ligne)));
  const secondes = textes.filter((ligne) => lignes.some((autre) => autre.x < ligne.x - 20 && memeHauteur(autre, ligne)));
  const depart = Math.min(...lignes.map(bordDe));
  const debuts: number[] = [];
  for (const x of secondes.map(bordDe).sort((a, b) => a - b)) {
    const suivies = textes.filter((ligne) => bordDe(ligne) > x - 3 && bordDe(ligne) < x + 14);
    const traversee = lignes.some((ligne) => ligne.x < x - 3 && ligne.fin > x - 2);
    if (suivies.length > 1 && !traversee && x - (debuts.at(-1) ?? depart) > 40) debuts.push(x);
  }
  return debuts.length ? [depart, ...debuts] : [];
}

/** Lignes de chaque colonne. */
export const separer = (lignes: Ligne[], debuts: number[]) =>
  debuts.map((debut, rang) => lignes.filter((ligne) => bordDe(ligne) > debut - 3 && bordDe(ligne) < (debuts[rang + 1] ?? Number.POSITIVE_INFINITY) - 3));

const aplatir = (etapes: Etape[]): Etape => ({
  ...etapes[0],
  titre: undefined,
  lignes: etapes.flatMap(({ titre, lieu, lignes }) => [...(titre ? [titre] : []), ...(lieu ? [lieu] : []), ...lignes]),
});

/** Range les étapes de gauche à droite puis de haut en bas ; une colonne qui dépasse les autres forme un seul bloc. */
export function croiser(colonnes: Etape[][]): Etape[] {
  const longueurs = colonnes.map(({ length }) => length);
  const reguliere = longueurs.every((longueur, rang) => !rang || (longueur <= longueurs[rang - 1] && longueur >= longueurs[0] - 1));
  if (!reguliere) return colonnes.filter(({ length }) => length).map(aplatir);
  return Array.from({ length: longueurs[0] }, (_, rang) => colonnes.flatMap((etapes) => etapes[rang] ?? [])).flat();
}
