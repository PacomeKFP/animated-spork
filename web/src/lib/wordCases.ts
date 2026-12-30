import { BorderStyle, type Paragraph, ShadingType, Table, TableCell, TableRow, VerticalAlign, WidthType } from "docx";
import { hexa } from "@/lib/wordLettres";
import { vide } from "@/lib/wordTextes";

export const PAGE = { largeur: 11906, hauteur: 16838 };
export const PEU = 280;
const SANS = { style: BorderStyle.NONE, size: 0, color: "auto" };
const AUCUNE = { top: SANS, bottom: SANS, left: SANS, right: SANS, insideHorizontal: SANS, insideVertical: SANS };

export type Marges = { haut: number; gauche: number; droite: number; bas?: number };
export const COLLEES = { haut: 0, gauche: 0, droite: PEU, bas: 0 };

function eclaircir(couleur: string, part = 0.88) {
  const canaux = [1, 3, 5].map((debut) => Number.parseInt(couleur.slice(debut, debut + 2), 16));
  return canaux
    .map((canal) =>
      Math.round(canal + (255 - canal) * part)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}

export function cellule(children: (Paragraph | Table)[], largeur: number, { haut, gauche, droite, bas = PEU }: Marges, fond?: string) {
  return new TableCell({
    children: children.length ? [...children, ...(children.at(-1) instanceof Table ? [vide()] : [])] : [vide()],
    verticalAlign: VerticalAlign.TOP,
    width: { size: largeur, type: WidthType.DXA },
    margins: { top: haut, bottom: bas, left: gauche, right: droite },
    shading: fond ? { type: ShadingType.CLEAR, color: "auto", fill: fond } : undefined,
  });
}

export const tableau = (cellules: TableCell[], largeurs: number[], hauteur = 0) => tableauDe([cellules], largeurs, hauteur);

export function tableauDe(rangees: TableCell[][], largeurs: number[], hauteur = 0) {
  return new Table({
    rows: rangees.map((children) => new TableRow({ children, height: hauteur ? { value: hauteur, rule: "atLeast" } : undefined })),
    columnWidths: largeurs,
    width: { size: largeurs.reduce((somme, largeur) => somme + largeur, 0), type: WidthType.DXA },
    borders: AUCUNE,
    layout: "fixed",
  });
}

export const fondDe = (nature: string, teinte: string) =>
  ["plein", "bandeau"].includes(nature) ? hexa(teinte) : nature === "pale" ? eclaircir(teinte) : undefined;
