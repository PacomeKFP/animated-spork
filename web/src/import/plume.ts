import type { PDFPageProxy } from "pdfjs-dist";
import { appliquer, composer, IDENTITE, type Matrice, type Plage } from "@/import/matrices";

/** Une lettre du PDF : position de sa ligne d'écriture en points, depuis le coin haut gauche. */
export type Signe = { texte: string; x: number; y: number; l: number; taille: number; police: string; couleur: string };
export type Forme = Plage & { fond?: string; bord?: string; epais: number; trace: string; courbe: boolean };
/** Image posée sur la page : la partie visible, et l'image entière quand elle est rognée. */
export type Vignette = Plage & { nom: string; ronde: boolean; entiere: Plage };
export type Traces = { signes: Signe[]; formes: Forme[]; images: Vignette[] };

export type Codes = typeof import("pdfjs-dist")["OPS"];
type Glyphe = { unicode: string; width: number; isSpace: boolean };
export type Etat = {
  matrice: Matrice;
  fond: string;
  bord: string;
  voile: number;
  epais: number;
  police: string;
  taille: number;
  approche: number;
  mots: number;
  etirement: number;
  saut: number;
  hausse: number;
  rendu: number;
  coupe: Forme | null;
};
export type Plume = { matrice: Matrice; x: number; y: number; ligneX: number; ligneY: number };
export type Lecture = Traces & { etat: Etat; pile: Etat[]; plume: Plume; decoupe: boolean; page: PDFPageProxy };
export type Action = (lecture: Lecture, valeurs: never[]) => void;

export const DEPART: Etat = {
  ...{ matrice: IDENTITE, fond: "#000000", bord: "#000000", voile: 1, epais: 1, police: "", taille: 0, coupe: null },
  ...{ approche: 0, mots: 0, etirement: 1, saut: 0, hausse: 0, rendu: 0 },
};
const INVISIBLE = 3;
/** Tout est ramené à la largeur d'une page A4, en points. */
export const LARGEUR_A4 = 595.28;

export const garder = (lecture: Lecture) => lecture.pile.push({ ...lecture.etat });
export const rendre = (lecture: Lecture) => {
  lecture.etat = lecture.pile.pop() ?? lecture.etat;
};
export const transformer = ({ etat }: Lecture, matrice: Matrice) => {
  etat.matrice = composer(etat.matrice, matrice);
};

/** Couleur d'un aplat transparent posé sur du blanc. */
export function eclaircir(couleur: string, voile: number) {
  if (voile > 0.99) return couleur;
  const parts = [1, 3, 5].map((debut) => Number.parseInt(couleur.slice(debut, debut + 2), 16));
  return `#${parts
    .map((part) =>
      Math.round(255 - (255 - part) * voile)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function avancer({ plume }: Lecture, x: number, y: number) {
  plume.ligneX += x;
  plume.ligneY += y;
  Object.assign(plume, { x: plume.ligneX, y: plume.ligneY });
}

function ecrire({ etat, plume, signes, page }: Lecture, glyphes: (Glyphe | number)[]) {
  const matrice = composer(etat.matrice, plume.matrice);
  const pas = etat.taille * ((page.commonObjs.get(etat.police).fontMatrix ?? [0.001])[0] as number);
  const echelle = Math.hypot(matrice[2], matrice[3]);
  for (const glyphe of glyphes) {
    if (typeof glyphe === "number") {
      plume.x -= (glyphe / 1000) * etat.taille * etat.etirement;
      continue;
    }
    const largeur = glyphe.width * pas * etat.etirement;
    const [x, y] = appliquer(matrice, plume.x, plume.y + etat.hausse);
    const [fin] = appliquer(matrice, plume.x + largeur, plume.y + etat.hausse);
    if (etat.rendu !== INVISIBLE && Math.abs(matrice[1]) < 0.01)
      signes.push({
        texte: glyphe.unicode,
        x,
        y,
        l: fin - x,
        taille: Math.abs(etat.taille) * echelle,
        police: etat.police,
        couleur: eclaircir(etat.fond, etat.voile),
      });
    plume.x += largeur + (etat.approche + (glyphe.isSpace ? etat.mots : 0)) * etat.etirement;
  }
}

export const poserTexte = (lecture: Lecture, matrice: Matrice) => {
  lecture.plume = { matrice, x: 0, y: 0, ligneX: 0, ligneY: 0 };
};
export const regler =
  (nom: keyof Etat, lire: (valeur: never) => unknown = (valeur) => valeur): Action =>
  ({ etat }, [valeur]) =>
    Object.assign(etat, { [nom]: lire(valeur) });

export function voiler({ etat }: Lecture, reglages: [string, unknown][]) {
  for (const [cle, valeur] of reglages) if (cle === "ca") etat.voile = valeur as number;
}

/** Instructions qui règlent et posent les textes. */
export const ecritures = (ops: Codes): Record<number, Action> => ({
  [ops.setFont]: ({ etat }, [police, taille]) => Object.assign(etat, { police, taille }),
  [ops.setCharSpacing]: regler("approche"),
  [ops.setWordSpacing]: regler("mots"),
  [ops.setHScale]: regler("etirement", (valeur: number) => valeur / 100),
  [ops.setLeading]: regler("saut", (valeur: number) => -valeur),
  [ops.setTextRise]: regler("hausse"),
  [ops.setTextRenderingMode]: regler("rendu"),
  [ops.beginText]: (lecture) => poserTexte(lecture, IDENTITE),
  [ops.setTextMatrix]: (lecture, [matrice]) => poserTexte(lecture, matrice),
  [ops.moveText]: (lecture, [x, y]) => avancer(lecture, x, y),
  [ops.nextLine]: (lecture) => avancer(lecture, 0, lecture.etat.saut),
  [ops.showText]: (lecture, [glyphes]) => ecrire(lecture, glyphes),
});
