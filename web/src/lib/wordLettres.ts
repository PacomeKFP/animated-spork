import { AlignmentType, ExternalHyperlink, type IParagraphOptions, type IRunOptions, type ParagraphChild, TextRun } from "docx";
import type { Lettre } from "@/lib/lettre";
import type { Police } from "@/lib/polices";
import { analyser, type Marques, RETOUR } from "@/lib/riche";
import type { Style } from "@/lib/styles";

const COURANTES: Partial<Record<Police, string>> = {
  inter: "Arial",
  arimo: "Arial",
  "work-sans": "Segoe UI",
  "open-sans": "Segoe UI",
  roboto: "Arial",
  montserrat: "Century Gothic",
  poppins: "Century Gothic",
  raleway: "Century Gothic",
  jost: "Century Gothic",
  "crimson-pro": "Times New Roman",
  tinos: "Times New Roman",
  "latin-modern": "Cambria",
  caladea: "Cambria",
  "source-serif-4": "Cambria",
  gelasio: "Georgia",
  "libre-baskerville": "Georgia",
  "playfair-display": "Georgia",
  lora: "Georgia",
  "eb-garamond": "Garamond",
  "cormorant-garamond": "Garamond",
};
const CALAGES = { gauche: AlignmentType.LEFT, centre: AlignmentType.CENTER, droite: AlignmentType.RIGHT, justifie: AlignmentType.JUSTIFIED };

export const police = (nom: Police) => COURANTES[nom] ?? "Calibri";
export const hexa = (couleur: string) => couleur.slice(1).toUpperCase();
/** Style du CV avec la taille réellement affichée, après réduction pour tenir sur une page. */
export type StyleWord = Style & { echelle: number };
export const demiPoints = (taille: number, { echelle }: StyleWord) => Math.max(8, Math.round(taille * 2 * echelle));

const vingtiemes = (points?: number) => (points === undefined ? undefined : Math.max(0, Math.round(points * 20)));
const definis = <T extends object>(objet: T) => Object.fromEntries(Object.entries(objet).filter(([, valeur]) => valeur !== undefined)) as T;

/** Réglages d'un texte, traduits pour Word. */
export const enWord = ({ police: nom, taille, couleur, gras, italique, souligne, capitales }: Lettre, style: StyleWord): IRunOptions =>
  definis({
    font: nom && police(nom),
    size: taille && demiPoints(taille, style),
    color: couleur && hexa(couleur),
    bold: gras,
    italics: italique,
    underline: souligne ? {} : undefined,
    allCaps: capitales,
  });

export const enParagraphe = ({ aligne, avant, apres, interligne, retrait, puce }: Lettre): Partial<IParagraphOptions> =>
  definis({
    indent: retrait ? { left: vingtiemes(retrait), hanging: puce?.x === undefined ? undefined : vingtiemes(retrait - puce.x) } : undefined,
    alignment: aligne && CALAGES[aligne],
    spacing:
      avant === undefined && apres === undefined && interligne === undefined
        ? undefined
        : definis({ before: vingtiemes(avant), after: vingtiemes(apres) ?? 0, line: interligne && Math.round(interligne * 200) }),
  });

const marquer = ({ b, n, i, u, c, e, k, s, p }: Marques, style: StyleWord): IRunOptions =>
  definis({
    bold: b === undefined ? (n === undefined ? undefined : false) : true,
    italics: i === undefined ? undefined : true,
    underline: u === undefined ? undefined : {},
    superScript: e === undefined ? undefined : true,
    color: k ? hexa(k) : c === undefined ? undefined : hexa(style.accent),
    size: s ? demiPoints(Number(s), style) : undefined,
    font: p ? police(p as Police) : undefined,
  });

/** Découpe « texte <b>gras</b> » en morceaux mis en forme, liens compris. */
export function morceler(texte: string, style: StyleWord, base: IRunOptions, lien?: string) {
  return analyser(texte.replaceAll("\u00ad", "")).flatMap(({ texte: passage, marques }): ParagraphChild[] => {
    const lignes = passage.split(RETOUR).map((text, rang) => new TextRun({ ...base, ...marquer(marques, style), text, break: rang ? 1 : undefined }));
    const adresse = marques.a ?? lien;
    return adresse ? [new ExternalHyperlink({ link: adresse, children: lignes })] : lignes;
  });
}
