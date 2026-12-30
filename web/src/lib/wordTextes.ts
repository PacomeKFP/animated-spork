import { AlignmentType, BorderStyle, type IRunOptions, LevelFormat, Paragraph, TabStopType, TextRun } from "docx";
import { type Element, FORMES, type Section } from "@/lib/cv";
import type { Lettre, Role } from "@/lib/lettre";
import { lettreDe } from "@/lib/mise";
import { FORMES_DE_THEME } from "@/lib/styles";
import { demiPoints, enParagraphe, enWord, hexa, morceler, police, type StyleWord } from "@/lib/wordLettres";

/** Contexte d'écriture : fond sombre, colonne étroite, case d'un tableau et largeur utile en vingtièmes de point. */
export type Encre = { sombre?: boolean; etroite?: boolean; cote?: boolean; enCase?: boolean; utile?: number };

/** Tailles par défaut en points, les mêmes qu'à l'écran. */
export const TAILLES = { grand: 22.5, moyen: 14.6, disponibilite: 9.1, coordonnees: 8.4, rubrique: 10.9, intitule: 9, dates: 8.1, lieu: 8.25, texte: 8.55 };
const BORD = 10700;

export const vide = () => new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 20, lineRule: "exact" } });
export const teinteDe = (sombre: boolean | undefined, couleur?: string) => (sombre ? "FFFFFF" : couleur);

export type Ligne = { texte: string; role: Role; reglage?: Lettre; base: IRunOptions; after?: number };

export function intitule({ titre, reglages }: Section, style: StyleWord, { sombre, cote, enCase }: Encre) {
  const lettre = lettreDe(style, "rubrique", cote, reglages?.titre);
  const color = lettre.couleur ? hexa(lettre.couleur) : teinteDe(sombre, hexa(style.teinte));
  const trait = lettre.filet ? hexa(lettre.filet) : ["souligne", "ligne", "court"].includes(style.titres) && color;
  const base = { font: police(style.titrage), bold: true, size: demiPoints(TAILLES.rubrique, style), color, allCaps: style.capitales };
  return new Paragraph({
    keepNext: !enCase,
    spacing: { before: 200, after: 80 },
    border: trait ? { bottom: { style: BorderStyle.SINGLE, size: 6, space: 2, color: trait } } : undefined,
    ...enParagraphe(lettre),
    children: morceler(titre, style, { ...base, ...enWord(lettre, style) }),
  });
}

/** Une ligne avec sa date calée à droite. */
function ligneDatee(gauche: Ligne, dates: Ligne | null, style: StyleWord, encre: Encre) {
  const [lettre, lettreDate] = [gauche, dates].map((ligne) => (ligne ? lettreDe(style, ligne.role, encre.cote, ligne.reglage) : {}));
  const droite = [{ type: TabStopType.RIGHT, position: encre.utile || BORD }];
  const date = dates?.texte ? [new TextRun({ text: "\t" }), ...morceler(dates.texte, style, { ...dates.base, ...enWord(lettreDate, style) })] : [];
  const children = [...morceler(gauche.texte, style, { ...gauche.base, ...enWord(lettre, style) }), ...date];
  return new Paragraph({ keepNext: !encre.enCase, tabStops: droite, spacing: { before: gauche.after }, ...enParagraphe(lettre), children });
}

function ecrits({ lignes, reglages }: Element, puces: boolean, style: StyleWord, { sombre, cote }: Encre) {
  const lettre = lettreDe(style, puces ? "puces" : "texte", cote, reglages?.lignes);
  const base = { font: police(style.police), size: demiPoints(TAILLES.texte, style), color: teinteDe(sombre), ...enWord(lettre, style) };
  const reference = lettre.puce?.signe ?? style.puces;
  return lignes.filter(Boolean).map(
    (ligne) =>
      new Paragraph({
        spacing: { after: 20 },
        ...enParagraphe({ ...lettre, avant: lettre.entre }),
        numbering: puces ? { reference: `puce-${reference}`, level: 0 } : undefined,
        children: morceler(ligne, style, base),
      }),
  );
}

export function etape(element: Element, section: Section, style: StyleWord, encre: Encre) {
  const { titre, dates, lieu, reglages } = element;
  const forme = FORMES[section.forme];
  const base = { font: police(style.police), color: teinteDe(encre.sombre) };
  const [grand, petit, tailleDate] = [TAILLES.intitule, TAILLES.lieu, TAILLES.dates].map((taille) => demiPoints(taille, style));
  const date: Ligne | null = forme.dates && dates ? { texte: dates, role: "dates", reglage: reglages?.dates, base: { ...base, size: tailleDate } } : null;
  const surLieu = style.dates === "lieu";
  const tete = { texte: titre, role: "intitule", reglage: reglages?.titre, base: { ...base, size: grand, bold: true }, after: 90 } as const;
  const place = {
    texte: lieu,
    role: "lieu",
    reglage: reglages?.lieu,
    base: { ...base, color: teinteDe(encre.sombre, "5F6368"), size: petit },
    after: 0,
  } as const;
  return [
    ...(forme.titre && (titre || (date && !surLieu)) ? [ligneDatee(tete, surLieu ? null : date, style, encre)] : []),
    ...(forme.dates && (lieu || (date && surLieu)) ? [ligneDatee(place, surLieu ? date : null, style, encre)] : []),
    ...ecrits(element, forme.puces, style, encre),
  ];
}

export function rubrique(section: Section, style: StyleWord, encre: Encre) {
  const contenu = section.elements.flatMap((element) => etape(element, section, style, encre));
  return contenu.length ? [...(section.titre ? [intitule(section, style, encre)] : []), ...contenu] : [];
}

const SIGNES: Record<string, string> = { rond: "•", cercle: "○", tiret: "–", carre: "▪", losange: "◆", losanges: "❖", fleche: "➤", coche: "✓", aucune: "" };

const niveau = (signe: string, couleur: string, size: number) => ({
  level: 0,
  format: LevelFormat.BULLET,
  text: SIGNES[signe] ?? "•",
  alignment: AlignmentType.LEFT,
  style: { paragraph: { indent: { left: 240, hanging: 200 } }, run: { color: hexa(couleur), size } },
});

export const numerotation = (style: StyleWord) => ({
  config: Object.keys(FORMES_DE_THEME.puces.choix).map((signe) => ({
    reference: `puce-${signe}`,
    levels: [niveau(signe, style.roles?.puces?.puce?.couleur ?? style.accent, demiPoints(signe === "rond" ? TAILLES.texte : TAILLES.texte * 0.75, style))],
  })),
});
