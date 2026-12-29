import { BorderStyle, Document, type ISectionOptions, Packer, type Paragraph, ShadingType, Table, TableCell, TableRow, VerticalAlign, WidthType } from "docx";
import type { CvDocument, Place } from "@/lib/cv";
import type { Style } from "@/lib/styles";
import { completer } from "@/lib/themes";
import { type Encre, enTete, numerotation, rubrique, vide } from "@/lib/wordTextes";

const PAGE = { largeur: 11906, hauteur: 16838 };
const COLONNE = 3560;
const MARGE = 850;
const PEU = 280;
const SANS = { style: BorderStyle.NONE, size: 0, color: "auto" };
const AUCUNE = { top: SANS, bottom: SANS, left: SANS, right: SANS, insideHorizontal: SANS, insideVertical: SANS };

const hexa = (couleur: string) => couleur.slice(1).toUpperCase();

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

function cellule(children: Paragraph[], largeur: number, fond?: string, haut = MARGE) {
  return new TableCell({
    children: children.length ? children : [vide()],
    verticalAlign: VerticalAlign.TOP,
    width: { size: largeur, type: WidthType.DXA },
    margins: { top: haut, bottom: PEU, left: MARGE * 0.7, right: MARGE * 0.7 },
    shading: fond ? { type: ShadingType.CLEAR, color: "auto", fill: fond } : undefined,
  });
}

function tableau(cellules: TableCell[], largeurs: number[], hauteur = 0) {
  return new Table({
    rows: [new TableRow({ children: cellules, height: hauteur ? { value: hauteur, rule: "atLeast" } : undefined })],
    columnWidths: largeurs,
    width: { size: PAGE.largeur, type: WidthType.DXA },
    borders: AUCUNE,
    layout: "fixed",
  });
}

const fondDe = (nature: string, teinte: string) => (["plein", "bandeau"].includes(nature) ? hexa(teinte) : nature === "pale" ? eclaircir(teinte) : undefined);

function enColonnes(cv: CvDocument, style: Style, blocs: (place: Place, encre: Encre) => Paragraph[]) {
  const large = Math.round(COLONNE * style.largeur);
  const dedans = style.entete === "cote";
  const sombre = style.cote === "plein";
  const cote = cellule(
    [...(dedans ? enTete(cv, style, { sombre, etroite: true }) : []), ...blocs("cote", { sombre, etroite: true })],
    large,
    fondDe(style.cote, style.teinte),
    dedans ? MARGE : PEU,
  );
  const corps = cellule(blocs("corps", { largeur: PAGE.largeur - large }), PAGE.largeur - large, undefined, dedans ? MARGE : PEU);
  const aGauche = style.disposition === "gauche";
  const largeurs = aGauche ? [large, PAGE.largeur - large] : [PAGE.largeur - large, large];
  return tableau(aGauche ? [cote, corps] : [corps, cote], largeurs, PAGE.hauteur - (dedans ? MARGE + PEU + 60 : 3000));
}

function composer(cv: CvDocument, style: Style): ISectionOptions["children"] {
  const blocs = (place: Place, encre: Encre) =>
    cv.sections.filter((section) => section.visible && section.place === place).flatMap((section) => rubrique(section, style, encre));
  const colonnes = ["gauche", "droite"].includes(style.disposition);
  const fond = fondDe(style.entete, style.teinte);
  const tete = tableau([cellule(enTete(cv, style, { sombre: style.entete === "bandeau" }), PAGE.largeur, fond, MARGE * 0.7)], [PAGE.largeur]);
  const suite = blocs("libre", {});
  if (colonnes) return [...(style.entete === "cote" ? [] : [tete, vide()]), enColonnes(cv, style, blocs), ...suite, vide()];
  const pleine = cellule([...blocs("corps", {}), ...blocs("cote", {}), ...suite], PAGE.largeur, undefined, 0);
  return [tete, vide(), tableau([pleine], [PAGE.largeur]), vide()];
}

/** CV en Word : mêmes textes, couleurs et colonnes, avec les polices présentes sur la plupart des ordinateurs. */
export function creerWord(cv: CvDocument) {
  const page = { size: { width: PAGE.largeur, height: PAGE.hauteur }, margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 } };
  const { nom, titre } = cv.entete;
  const style = completer(cv.style);
  const sections = [{ properties: { page }, children: composer(cv, style) }];
  return Packer.toBlob(new Document({ creator: nom, title: `${titre}, ${nom}`, numbering: numerotation(style), sections }));
}
