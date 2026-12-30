import {
  AlignmentType,
  HorizontalPositionRelativeFrom,
  type IImageOptions,
  ImageRun,
  type IRunOptions,
  Paragraph,
  TextRun,
  VerticalPositionRelativeFrom,
} from "docx";
import { type ChampEntete, type CvDocument, type Entete, RANGS, SAUT } from "@/lib/cv";
import { reconnaitre } from "@/lib/icones";
import { lettreDe } from "@/lib/mise";
import { fondDe } from "@/lib/wordCases";
import { demiPoints, enParagraphe, enWord, hexa, morceler, police, type StyleWord } from "@/lib/wordLettres";
import { type Encre, type Ligne, TAILLES, teinteDe } from "@/lib/wordTextes";

const LARGEUR = 595.28;
const SEPARATIONS: Record<string, string> = { trait: "  |  ", barre: " | ", point: " • ", espace: "    " };

function ecrire({ texte, role, reglage, base, after = 60 }: Ligne, style: StyleWord, { cote }: Encre) {
  const lettre = lettreDe(style, role, cote, reglage);
  const centre = style.alignement === "centre" || style.entete === "centre";
  const alignment = centre ? AlignmentType.CENTER : style.alignement === "droite" ? AlignmentType.RIGHT : AlignmentType.LEFT;
  return new Paragraph({ alignment, spacing: { after }, ...enParagraphe(lettre), children: morceler(texte, style, { ...base, ...enWord(lettre, style) }) });
}

function contacts({ entete }: CvDocument, style: StyleWord, encre: Encre) {
  const base = { font: police(style.police), size: demiPoints(TAILLES.coordonnees, style), color: teinteDe(encre.sombre) };
  const lettre = lettreDe(style, "coordonnees", encre.cote, entete.reglages?.coordonnees);
  const lignes = encre.etroite || style.contact !== "ligne" ? entete.coordonnees.map((ligne) => [ligne]) : decouper(entete.coordonnees);
  const centre = style.alignement === "centre" || style.entete === "centre" ? AlignmentType.CENTER : AlignmentType.LEFT;
  return lignes.map((ligne, numero) => {
    const morceaux = ligne.flatMap((texte, rang) => [
      ...(rang ? [new TextRun({ ...base, ...enWord(lettre, style), text: SEPARATIONS[style.separateur] })] : []),
      ...morceler(texte, style, { ...base, ...enWord(lettre, style) }, reconnaitre(texte, entete.nom).lien || undefined),
    ]);
    const place = enParagraphe(numero ? { ...lettre, avant: lettre.entre ?? 0 } : lettre);
    return new Paragraph({ alignment: centre, spacing: { after: 30 }, ...place, children: morceaux });
  });
}

function decouper(coordonnees: string[]) {
  const lignes: string[][] = [[]];
  for (const ligne of coordonnees.filter(Boolean))
    if (ligne === SAUT) lignes.push([]);
    else lignes.at(-1)?.push(ligne);
  return lignes;
}

const PIXELS = 96 / 72;
const EMU = 12_700;

/** Coin de l'en-tête sur la page d'un CV importé, en points. */
function coinDe({ rangs = RANGS, reglages }: Entete, style: StyleWord) {
  const { disposition, entete, gabarit } = style;
  const haut = lettreDe(style, rangs.flat()[0], entete === "cote", reglages?.[rangs.flat()[0]]).avant ?? 0;
  if (!gabarit || !["gauche", "droite"].includes(disposition) || !["cote", "corps"].includes(entete)) return { gauche: 0, haut };
  const [colonne, corps] = disposition === "gauche" ? [0, gabarit.colonne] : [LARGEUR - gabarit.colonne, 0];
  return { gauche: entete === "cote" ? colonne + gabarit.cote[3] : corps + gabarit.corps[3], haut };
}

const image = (photo: string, reste: Pick<IImageOptions, "transformation" | "floating">) =>
  new ImageRun({ type: "jpg", data: Uint8Array.from(atob(photo.split(",")[1]), (lettre) => lettre.charCodeAt(0)), ...reste } as IImageOptions);

/** Photo d'un CV importé, à sa place exacte : Word la repère depuis le bord de la case où elle se trouve, d'une abscisse à l'autre. */
export function photoPosee({ entete }: CvDocument, style: StyleWord, debut: number, fin: number) {
  const { photo, cadre } = entete;
  if (!photo || !cadre || !style.gabarit) return [];
  const { gauche, haut } = coinDe(entete, style);
  const [x, y] = [cadre.x + gauche, cadre.y + haut];
  if (x + cadre.l / 2 < debut || x + cadre.l / 2 > fin) return [];
  const [horizontal, vertical] = [x - debut, y].map((place) => Math.round(Math.max(0, place) * EMU));
  const floating = {
    horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: horizontal },
    verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: vertical },
  };
  const transformation = { width: cadre.l * PIXELS, height: cadre.h * PIXELS };
  return [new Paragraph({ spacing: { before: 0, after: 0, line: 20, lineRule: "exact" }, children: [image(photo, { transformation, floating })] })];
}

/** Couleur de fond de l'en-tête : celle du CV importé, ou celle du thème. */
export const fondEntete = ({ entete }: CvDocument, { entete: nature, teinte }: StyleWord) => {
  const fond = entete.reglages?.entete?.fond;
  return fond ? hexa(fond) : fondDe(nature, teinte);
};

export function enTete(cv: CvDocument, style: StyleWord, encre: Encre) {
  const { photo, cadre, rangs = RANGS, reglages } = cv.entete;
  const { sombre, etroite } = encre;
  const premier = rangs.flat().find((champ) => champ === "titre" || champ === "nom");
  const tailles = (etroite ? [17.2, 12] : [TAILLES.grand, TAILLES.moyen]).map((taille) => demiPoints(taille, style));
  const base = (champ: ChampEntete): IRunOptions =>
    champ === "disponibilite"
      ? { font: police(style.police), size: demiPoints(TAILLES.disponibilite, style), bold: true, color: teinteDe(sombre, hexa(style.accent)) }
      : {
          font: police(style.titrage),
          bold: true,
          size: tailles[champ === premier ? 0 : 1],
          color: teinteDe(sombre, champ === premier ? hexa(style.teinte) : undefined),
        };
  const lignes = rangs.flat().flatMap((champ) => {
    if (champ === "coordonnees") return contacts(cv, style, encre);
    const texte = cv.entete[champ];
    return texte ? [ecrire({ texte, role: champ, reglage: reglages?.[champ], base: base(champ) }, style, encre)] : [];
  });
  const libre = photo && !(cadre && style.gabarit);
  return [...(libre ? [new Paragraph({ children: [image(photo, { transformation: { width: 88, height: 88 } })] })] : []), ...lignes];
}
