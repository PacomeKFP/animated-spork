import { AlignmentType, BorderStyle, ImageRun, type IRunOptions, LevelFormat, Paragraph, TabStopType, TextRun } from "docx";
import { type CvDocument, type Element, FORMES, type Section } from "@/lib/cv";
import type { Police } from "@/lib/polices";
import type { Style } from "@/lib/styles";

export type Encre = { sombre?: boolean; etroite?: boolean; largeur?: number };

const COURANTES: Partial<Record<Police, string>> = {
  inter: "Arial",
  "work-sans": "Segoe UI",
  montserrat: "Century Gothic",
  poppins: "Century Gothic",
  raleway: "Century Gothic",
  jost: "Century Gothic",
  "crimson-pro": "Times New Roman",
  "source-serif-4": "Cambria",
  "libre-baskerville": "Georgia",
  "playfair-display": "Georgia",
  lora: "Georgia",
  "eb-garamond": "Garamond",
  "cormorant-garamond": "Garamond",
};
const CORPS = 19;
const BORD = 10700;
const police = (nom: Police) => COURANTES[nom] ?? "Calibri";
const hexa = (couleur: string) => couleur.slice(1).toUpperCase();

export const vide = () => new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 20, lineRule: "exact" } });

/** Découpe « texte <b>gras</b> » en morceaux mis en forme. */
function morceler(texte: string, style: Style, base: IRunOptions) {
  const ouvertes = new Set<string>();
  return texte.split(/(<\/?[biuc]>)/).flatMap((morceau) => {
    const balise = /^<(\/?)([biuc])>$/.exec(morceau);
    if (balise) {
      if (balise[1]) ouvertes.delete(balise[2]);
      else ouvertes.add(balise[2]);
      return [];
    }
    if (!morceau) return [];
    const forme = { bold: ouvertes.has("b") || base.bold, italics: ouvertes.has("i"), underline: ouvertes.has("u") ? {} : undefined };
    return [
      new TextRun({ font: police(style.police), size: CORPS, ...base, ...forme, ...(ouvertes.has("c") && { color: hexa(style.accent) }), text: morceau }),
    ];
  });
}

export function enTete({ entete: { titre, nom, disponibilite, coordonnees, photo } }: CvDocument, style: Style, { sombre, etroite }: Encre) {
  const alignment = style.alignement === "centre" || style.entete === "centre" ? AlignmentType.CENTER : AlignmentType.LEFT;
  const color = sombre ? "FFFFFF" : undefined;
  const titrage = { font: police(style.titrage), bold: true };
  const ligne = (texte: string, base: IRunOptions, after = 60) =>
    new Paragraph({ alignment, spacing: { after }, children: morceler(texte, style, { color, ...base }) });
  const contacts = coordonnees.filter(Boolean);
  const data = photo ? Uint8Array.from(atob(photo.split(",")[1]), (lettre) => lettre.charCodeAt(0)) : null;
  return [
    ...(data ? [new Paragraph({ alignment, children: [new ImageRun({ type: "jpg", data, transformation: { width: 88, height: 88 } })] })] : []),
    ligne(titre, { ...titrage, size: etroite ? 32 : 42, color: color ?? hexa(style.teinte) }),
    ligne(nom, { ...titrage, size: etroite ? 24 : 27 }),
    ...(disponibilite ? [ligne(disponibilite, { bold: true, color: color ?? hexa(style.accent) })] : []),
    ...(etroite ? contacts : [contacts.join("  |  ")]).map((texte) => ligne(texte, { size: CORPS - 1 }, 30)),
  ];
}

function intitule(titre: string, style: Style, { sombre }: Encre) {
  const color = sombre ? "FFFFFF" : hexa(style.teinte);
  const trait = ["souligne", "ligne", "court"].includes(style.titres);
  return new Paragraph({
    keepNext: true,
    spacing: { before: 200, after: 80 },
    border: trait ? { bottom: { style: BorderStyle.SINGLE, size: 6, space: 2, color } } : undefined,
    children: morceler(titre, style, { font: police(style.titrage), bold: true, size: 25, color, allCaps: style.capitales }),
  });
}

function etape({ titre, dates, lieu, lignes }: Element, section: Section, style: Style, { sombre, largeur = 11906 }: Encre) {
  const forme = FORMES[section.forme];
  const color = sombre ? "FFFFFF" : undefined;
  const droite = [{ type: TabStopType.RIGHT, position: largeur - 11906 + BORD }];
  const date = forme.dates && dates ? [new TextRun({ text: "\t", size: CORPS }), ...morceler(dates, style, { color, size: CORPS - 1 })] : [];
  const tete = forme.titre && (titre || dates);
  return [
    ...(tete
      ? [new Paragraph({ keepNext: true, tabStops: droite, spacing: { before: 90 }, children: [...morceler(titre, style, { color, bold: true }), ...date] })]
      : []),
    ...(forme.dates && lieu ? [new Paragraph({ keepNext: true, children: morceler(lieu, style, { color: color ?? "5F6368", size: CORPS - 1 }) })] : []),
    ...lignes.filter(Boolean).map(
      (ligne) =>
        new Paragraph({
          spacing: { after: 20 },
          numbering: forme.puces ? { reference: "puces", level: 0 } : undefined,
          children: morceler(ligne, style, { color }),
        }),
    ),
  ];
}

export function rubrique(section: Section, style: Style, encre: Encre) {
  const contenu = section.elements.flatMap((element) => etape(element, section, style, encre));
  return contenu.length ? [...(section.titre ? [intitule(section.titre, style, encre)] : []), ...contenu] : [];
}

const SIGNES: Record<string, string> = { rond: "•", tiret: "–", carre: "▪", aucune: "" };

export const numerotation = ({ puces, accent }: Style) => ({
  config: [
    {
      reference: "puces",
      levels: [
        {
          level: 0,
          format: LevelFormat.BULLET,
          text: SIGNES[puces] ?? "•",
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 240, hanging: 200 } }, run: { color: hexa(accent) } },
        },
      ],
    },
  ],
});
