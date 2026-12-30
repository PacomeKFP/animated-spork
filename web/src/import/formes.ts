import type { Ligne } from "@/import/lignes";
import type { Plage } from "@/import/matrices";
import type { Forme } from "@/import/plume";
import type { Colonne, Format } from "@/import/zones";

export type Filet = { x: number; l: number; y: number; epais: number; couleur: string };
/** « bandeau » : aplat derrière l'en-tête ; « entier » quand il va d'un bord à l'autre de la page. */
export type Fonds = { page?: string; bandeau?: Forme; entier?: boolean; colonne?: Forme };
export type Decor = { fonds: Fonds; icones: Forme[]; restes: Forme[] };

const BLANC = "#ffffff";
const couleurDe = ({ fond, bord }: Forme) => fond ?? bord ?? "#000000";
const contient = (grande: Forme, petite: Forme) =>
  petite.x > grande.x - 1.5 && petite.y > grande.y - 1.5 && petite.x + petite.l < grande.x + grande.l + 1.5 && petite.y + petite.h < grande.y + grande.h + 1.5;

/** Grands aplats : page, bandeau du haut et colonne. */
function chercherFonds(formes: Forme[], colonne: Colonne | null, { largeur, page }: Format): Fonds {
  const larges = formes.filter(({ fond, l }) => fond && fond !== BLANC && l > 0.8 * largeur);
  const bandeau = larges.find(({ y, h }) => y < 40 && h > 25 && h < 0.45 * page);
  const entier = bandeau && bandeau.x < 2 && bandeau.y < 2 && bandeau.l > largeur - 4 && !bandeau.courbe;
  return { page: larges.find(({ l, h }) => l > 0.92 * largeur && h > 0.95 * page)?.fond, bandeau, entier, colonne: colonne?.fond };
}

/** Une forme de la couleur de ce qu'elle recouvre ne se voit pas. */
function invisibles(formes: Forme[], fonds: Fonds) {
  const grands = [fonds.bandeau, fonds.colonne].filter((forme) => !!forme);
  return formes.filter((forme) => {
    if (!forme.fond || forme.bord) return false;
    const dessous = grands.find((grand) => grand !== forme && (contient(grand, forme) || (grand.x === forme.x && grand.l === forme.l)));
    return forme.fond === (dessous?.fond ?? fonds.page ?? BLANC);
  });
}

const milieu = ({ y, h }: Forme) => y + h / 2;
const hauteurDe = ({ y, taille }: Ligne) => y - 0.32 * taille;

function aGauche(forme: Forme, lignes: Ligne[]) {
  const proches = lignes.filter(({ x, taille, ...ligne }) => {
    const ecart = x - forme.x - forme.l;
    return ecart > 0 && ecart < 30 && Math.abs(milieu(forme) - hauteurDe({ x, taille, ...ligne })) < 0.5 * taille;
  });
  return proches.sort((a, b) => a.x - b.x)[0];
}

const englober = (une: Plage, autre: Plage): Plage => {
  const [x, y] = [Math.min(une.x, autre.x), Math.min(une.y, autre.y)];
  return { x, y, l: Math.max(une.x + une.l, autre.x + autre.l) - x, h: Math.max(une.y + une.h, autre.y + autre.h) - y };
};

const signer = ({ l, h, courbe, fond }: Forme) => (l > 2.2 * h ? "tiret" : courbe ? (fond ? "rond" : "cercle") : "carre");

/** Une petite forme devant une ligne est sa puce, ou une icône devant une coordonnée. */
function poserPuces(formes: Forme[], lignes: Ligne[], entete: Set<Ligne>) {
  const [puces, icones] = [new Set<Forme>(), new Set<Forme>()];
  for (const forme of formes) {
    const ligne = forme.l < 14 && forme.h < 14 ? aGauche(forme, lignes) : undefined;
    if (!ligne) continue;
    if (entete.has(ligne) && Math.min(forme.l, forme.h) > 2) {
      ligne.icone = { ...(ligne.icone ? englober(ligne.icone, forme) : forme), couleur: couleurDe(forme) };
      icones.add(forme);
    }
    if (!entete.has(ligne) && forme.l < 0.9 * ligne.taille && forme.h < 0.9 * ligne.taille && !ligne.puce) {
      ligne.puce = {
        signe: signer(forme),
        x: forme.x + forme.l / 2,
        y: milieu(forme),
        taille: Math.max(forme.l, forme.h),
        couleur: couleurDe(forme),
        exacte: true,
      };
      puces.add(forme);
    }
  }
  return { puces, icones };
}

/** Trait horizontal posé juste sous un titre, sur toute la largeur de sa zone. */
function poserFilets(formes: Forme[], titres: Ligne[], largeurDe: (ligne: Ligne) => number) {
  return new Set(
    formes.filter((forme) => {
      if (forme.h > 3 || forme.l < 25) return false;
      const y = forme.fond ? milieu(forme) : forme.y;
      const dessus = titres.filter((ligne) => y - ligne.y > 0 && y - ligne.y < 1.4 * ligne.taille && forme.x < ligne.fin && forme.x + forme.l > ligne.x);
      const ligne = dessus.sort((a, b) => b.y - a.y)[0];
      if (!ligne || ligne.filet || Math.abs(forme.l - largeurDe(ligne)) > 0.1 * forme.l) return false;
      ligne.filet = { x: forme.x, l: forme.l, y, epais: forme.fond ? forme.h : forme.epais, couleur: couleurDe(forme) };
      return true;
    }),
  );
}

type Textes = { lignes: Ligne[]; titres: Ligne[]; entete: Ligne[]; largeurDe: (ligne: Ligne) => number };

/** Trie les formes : fonds, puces, filets et icônes ont leur place dans le document, les autres restent des dessins. */
export function trier(formes: Forme[], { lignes, titres, entete, largeurDe }: Textes, colonne: Colonne | null, format: Format): Decor {
  const fonds = chercherFonds(formes, colonne, format);
  const visibles = formes.filter((forme) => (!invisibles(formes, fonds).includes(forme) && forme.fond !== undefined) || forme.bord !== undefined);
  const filets = poserFilets(visibles, [...titres, ...entete], largeurDe);
  const { puces, icones } = poserPuces(
    visibles.filter((forme) => !filets.has(forme)),
    lignes,
    new Set(entete),
  );
  const grands = [fonds.entier && fonds.bandeau, fonds.colonne];
  const restes = visibles.filter(
    (forme) => !filets.has(forme) && !puces.has(forme) && !icones.has(forme) && !grands.includes(forme) && forme.h < 0.95 * format.page,
  );
  return { fonds, icones: [...icones], restes };
}
