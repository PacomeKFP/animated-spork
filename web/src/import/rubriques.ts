import { contenu, type Ligne, type Morceau } from "@/import/lignes";
import { enCapitales, estDate, estRubrique } from "@/import/motifs";

export type Rubrique = { titre?: Ligne[]; lignes: Ligne[] };

/** Le style le plus présent dans une ligne, en nombre de lettres. */
export const principal = ({ morceaux }: Pick<Ligne, "morceaux">): Morceau =>
  morceaux.filter(({ icones }) => !icones).reduce((a, b) => (b.texte.length > a.texte.length ? b : a), morceaux[0]);

export function signature(ligne: Ligne) {
  const { police, gras, italique, taille, couleur } = principal(ligne);
  return [police, gras, italique, taille.toFixed(1), couleur, enCapitales(contenu(ligne))].join();
}

const frequente = (cles: string[]) => {
  const groupes = [...Map.groupBy(cles, (cle) => cle)].sort((a, b) => b[1].length - a[1].length);
  return groupes[0]?.[0];
};

/** Titres de rubrique : le style commun aux lignes qui portent un nom de rubrique connu. */
export function chercherTitres(lignes: Ligne[]) {
  const seules = lignes.filter((ligne) => !lignes.some((autre) => autre.x < ligne.x && Math.abs(autre.y - ligne.y) < 2));
  const connus = seules.filter((ligne) => estRubrique(contenu(ligne)) && !estDate(contenu(ligne)));
  const style = frequente(connus.map(signature));
  const memes = seules.filter((ligne) => signature(ligne) === style && contenu(ligne).length < 60 && !ligne.puce);
  const sures = memes.filter((ligne) => connus.includes(ligne));
  return new Set(sures.length * 2 >= memes.length ? memes : sures);
}

/** Un titre trop long continue juste en dessous, au même endroit. */
function prolonge({ titre = [] }: Rubrique, ligne: Ligne) {
  const dernier = titre.at(-1);
  return !!dernier && Math.abs(dernier.x - ligne.x) < 2 && ligne.y - dernier.y < 1.5 * ligne.taille;
}

/** Lignes réparties sous leur titre ; celles d'avant le premier titre sont rendues à part. */
export function decouper(lignes: Ligne[]): { avant: Ligne[]; rubriques: Rubrique[] } {
  const titres = chercherTitres(lignes);
  const avant: Ligne[] = [];
  const rubriques: Rubrique[] = [];
  const hauteur = (ligne: Ligne) => ligne.y - (titres.has(ligne) ? 0.4 * ligne.taille : 0);
  for (const ligne of lignes.toSorted((a, b) => hauteur(a) - hauteur(b) || a.x - b.x)) {
    const [precedente] = rubriques.slice(-1);
    if (titres.has(ligne) && precedente && prolonge(precedente, ligne)) precedente.titre?.push(ligne);
    else if (titres.has(ligne)) rubriques.push({ titre: [ligne], lignes: [] });
    else (rubriques.at(-1)?.lignes ?? avant).push(ligne);
  }
  return { avant, rubriques };
}
