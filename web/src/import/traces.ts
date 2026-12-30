import type { PDFPageProxy } from "pdfjs-dist";
import { appliquer, encadrer, IDENTITE, type Matrice } from "@/import/matrices";
import {
  type Action,
  type Codes,
  DEPART,
  type Etat,
  eclaircir,
  ecritures,
  garder,
  LARGEUR_A4,
  type Lecture,
  type Plume,
  poserTexte,
  regler,
  rendre,
  type Traces,
  transformer,
  voiler,
} from "@/import/plume";

const TRACER = [
  { lettre: "M", taille: 2 },
  { lettre: "L", taille: 2 },
  { lettre: "C", taille: 6 },
  { lettre: "Q", taille: 4 },
  { lettre: "Z", taille: 0 },
];

/** Opérations qui remplissent une forme ou en tracent le contour. */
const PEINTURES = { fond: new Set<number>(), bord: new Set<number>() };

/** Tracé du PDF, réécrit en coordonnées de page. */
function lireTrace(matrice: Matrice, donnees: ArrayLike<number>) {
  const points: [number, number][] = [];
  let [trace, courbe] = ["", false];
  for (let rang = 0; rang < donnees.length; ) {
    const { lettre, taille } = TRACER[donnees[rang++]];
    const places = Array.from({ length: taille / 2 }, (_, i) => appliquer(matrice, donnees[rang + i * 2], donnees[rang + i * 2 + 1]));
    rang += taille;
    courbe ||= taille > 2;
    points.push(...places);
    trace += lettre + places.map((place) => place.map((valeur) => Math.round(valeur * 100) / 100).join(" ")).join(" ");
  }
  return { ...encadrer(points), trace, courbe };
}

type Chemin = [peindre: number, [ArrayLike<number> | null]];

function tracer(lecture: Lecture, [peindre, [donnees]]: Chemin) {
  const { etat, formes } = lecture;
  if (!donnees) return;
  const forme = { ...lireTrace(etat.matrice, donnees), epais: etat.epais * Math.hypot(etat.matrice[0], etat.matrice[1]) };
  if (lecture.decoupe) etat.coupe = forme;
  lecture.decoupe = false;
  const [fond, bord] = [PEINTURES.fond.has(peindre), PEINTURES.bord.has(peindre)];
  if ((fond || bord) && etat.voile > 0.02)
    formes.push({ ...forme, fond: fond ? eclaircir(etat.fond, etat.voile) : undefined, bord: bord ? etat.bord : undefined });
}

function poser({ etat, images }: Lecture, nom: string) {
  const coins = [appliquer(etat.matrice, 0, 0), appliquer(etat.matrice, 1, 1), appliquer(etat.matrice, 0, 1), appliquer(etat.matrice, 1, 0)];
  const [image, { coupe }] = [encadrer(coins), etat];
  const dedans = coupe && coupe.l < image.l * 1.02 && coupe.h < image.h * 1.02 ? coupe : image;
  images.push({ x: dedans.x, y: dedans.y, l: dedans.l, h: dedans.h, nom, ronde: !!coupe?.courbe && dedans === coupe, entiere: image });
}

const couper: Action = (lecture) => {
  lecture.decoupe = true;
};

/** Instructions qui règlent et posent les formes et les images. */
const dessins = (ops: Codes): Record<number, Action> => ({
  [ops.save]: garder,
  [ops.restore]: rendre,
  [ops.transform]: (lecture, matrice) => transformer(lecture, matrice as unknown as Matrice),
  [ops.paintFormXObjectBegin]: (lecture, [matrice]) => {
    garder(lecture);
    if (matrice) transformer(lecture, matrice);
  },
  [ops.paintFormXObjectEnd]: rendre,
  [ops.setGState]: (lecture, [reglages]) => voiler(lecture, reglages),
  [ops.setLineWidth]: regler("epais"),
  [ops.setFillRGBColor]: regler("fond"),
  [ops.setStrokeRGBColor]: regler("bord"),
  [ops.clip]: couper,
  [ops.eoClip]: couper,
  [ops.constructPath]: (lecture, chemin) => tracer(lecture, chemin as unknown as Chemin),
  [ops.paintImageXObject]: (lecture, [nom]) => poser(lecture, nom),
});

/** Rejoue les instructions de dessin d'une page pour retrouver chaque lettre, forme et image. */
export async function lireTraces(page: PDFPageProxy, ops: Codes, decalage = 0): Promise<Traces> {
  const { fnArray, argsArray } = await page.getOperatorList();
  const [, , largeur, hauteur] = page.view;
  const { fill, eoFill, fillStroke, eoFillStroke, closeFillStroke, closeEOFillStroke, stroke, closeStroke } = ops;
  PEINTURES.fond = new Set([fill, eoFill, fillStroke, eoFillStroke, closeFillStroke, closeEOFillStroke]);
  PEINTURES.bord = new Set([stroke, closeStroke, fillStroke, eoFillStroke, closeFillStroke, closeEOFillStroke]);
  const [a, b, c, d, e, f] = page.getViewport({ scale: LARGEUR_A4 / largeur }).transform;
  const etat: Etat = { ...DEPART, matrice: [a, b, c, d, e, f + decalage] };
  const lecture: Lecture = { signes: [], formes: [], images: [], etat, pile: [], plume: {} as Plume, decoupe: false, page };
  poserTexte(lecture, IDENTITE);
  const actions = { ...dessins(ops), ...ecritures(ops) };
  for (const [rang, code] of fnArray.entries()) actions[code]?.(lecture, argsArray[rang] ?? []);
  const { signes, formes, images } = lecture;
  const bas = decalage + (hauteur * LARGEUR_A4) / largeur;
  return { signes: signes.filter(({ x, y }) => x > -2 && x < LARGEUR_A4 + 2 && y > decalage - 2 && y < bas + 2), formes, images };
}
