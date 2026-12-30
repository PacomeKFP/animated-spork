import { Document, type ISectionOptions, Packer, type Paragraph, type Table } from "docx";
import type { CvDocument, Section } from "@/lib/cv";
import { type Groupe, grouper, rangees } from "@/lib/groupes";
import { brut } from "@/lib/riche";
import { completer } from "@/lib/themes";
import { COLLEES, cellule, fondDe, type Marges, PAGE, PEU, tableau, tableauDe } from "@/lib/wordCases";
import { enTete } from "@/lib/wordEntete";
import { demiPoints, police, type StyleWord } from "@/lib/wordLettres";
import { type Encre, etape, intitule, numerotation, rubrique, TAILLES, vide } from "@/lib/wordTextes";

const COLONNE = 3560;
const MARGE = 850;
const VINGTIEMES = 20;

/** Marges en vingtièmes de point, reprises du CV importé quand il y en a un. */
function marges({ gabarit }: StyleWord, zone: "entete" | "corps" | "cote", haut: number): Marges {
  if (!gabarit) return { haut, gauche: MARGE * 0.7, droite: MARGE * 0.7 };
  const [sommet, droite, , gauche] = gabarit[zone];
  return { haut: sommet * VINGTIEMES, gauche: gauche * VINGTIEMES, droite: droite * VINGTIEMES };
}

/** Contenu d'une rubrique réparti sur plusieurs colonnes, comme à l'écran. */
function repartir(section: Section, style: StyleWord, encre: Encre, colonnes: number) {
  const largeurs = Array.from({ length: colonnes }, () => Math.floor((encre.utile ?? 0) / colonnes));
  const cellules = section.elements.map((element) => cellule(etape(element, section, style, { ...encre, enCase: true }), largeurs[0], COLLEES));
  while (cellules.length % colonnes) cellules.push(cellule([], largeurs[0], COLLEES));
  const rangees = Array.from({ length: cellules.length / colonnes }, (_, rang) => cellules.slice(rang * colonnes, (rang + 1) * colonnes));
  return [...(section.titre ? [intitule(section, style, encre)] : []), tableauDe(rangees, largeurs)];
}

function ecrire(section: Section, style: StyleWord, encre: Encre) {
  const colonnes = section.colonnes ?? (section.place === "cote" && !encre.cote ? 2 : 1);
  return colonnes > 1 && section.elements.length > 1 ? repartir(section, style, encre, colonnes) : rubrique(section, style, encre);
}

type Blocs = (sections: Section[], encre: Encre) => (Paragraph | Table)[];

/** Des rubriques côte à côte deviennent les cellules d'un tableau sans bordure. */
const enRangees =
  (style: StyleWord): Blocs =>
  (sections, encre) =>
    rangees(sections).flatMap((rangee) => {
      if (rangee.length === 1) return ecrire(rangee[0], style, encre);
      const largeurs = rangee.map(({ largeur = 6 }) => Math.round(((encre.utile ?? 0) * largeur) / 6));
      const remplir = (section: Section, i: number) =>
        cellule(ecrire(section, style, { ...encre, enCase: true, utile: largeurs[i] - PEU }), largeurs[i], COLLEES);
      return [tableau(rangee.map(remplir), largeurs)];
    });

function enColonnes(cv: CvDocument, style: StyleWord, { corps, cote }: Groupe, seul: boolean) {
  const large = style.gabarit ? style.gabarit.colonne * VINGTIEMES : Math.round(COLONNE * style.largeur);
  const [dansCote, dansCorps, sombre] = [style.entete === "cote", style.entete === "corps", style.cote === "plein"];
  const [bords, bordsCorps] = [marges(style, "cote", dansCote ? MARGE : PEU), marges(style, "corps", dansCote || dansCorps ? MARGE : PEU)];
  const blocs = enRangees(style);
  const encreCote = { sombre, etroite: true, cote: true, utile: large - bords.gauche - bords.droite };
  const encreCorps = { utile: PAGE.largeur - large - bordsCorps.gauche - bordsCorps.droite };
  const cellules = [
    cellule([...(dansCote ? enTete(cv, style, encreCote) : []), ...blocs(cote, encreCote)], large, bords, fondDe(style.cote, style.teinte)),
    cellule([...(dansCorps ? enTete(cv, style, encreCorps) : []), ...blocs(corps, encreCorps)], PAGE.largeur - large, bordsCorps),
  ];
  const largeurs = [large, PAGE.largeur - large];
  const hauteur = seul ? PAGE.hauteur - (dansCote || dansCorps ? 100 : 3000) : 0;
  return style.disposition === "gauche" ? tableau(cellules, largeurs, hauteur) : tableau(cellules.toReversed(), largeurs.toReversed(), hauteur);
}

function composer(cv: CvDocument, style: StyleWord): ISectionOptions["children"] {
  const groupes = grouper(cv.sections);
  const bords = marges(style, "corps", 0);
  const utile = PAGE.largeur - bords.gauche - bords.droite;
  const pleine = (sections: Section[]) => tableau([cellule(enRangees(style)(sections, { utile }), PAGE.largeur, { ...bords, haut: 0 })], [PAGE.largeur]);
  const colonnes = ["gauche", "droite"].includes(style.disposition);
  const interne = colonnes && ["cote", "corps"].includes(style.entete);
  const fond = fondDe(style.entete, style.teinte);
  const contenu = enTete(cv, style, { sombre: style.entete === "bandeau", utile });
  const tete = tableau([cellule(contenu, PAGE.largeur, marges(style, "entete", MARGE * 0.7), fond)], [PAGE.largeur]);
  const suite = groupes.flatMap((groupe) => {
    if (groupe.bande) return [pleine([groupe.bande]), vide()];
    const etroit = colonnes && (groupe.cote.length || groupes.length === 1 || interne);
    return [etroit ? enColonnes(cv, style, groupe, groupes.length === 1) : pleine([...groupe.corps, ...groupe.cote]), vide()];
  });
  const libres = cv.sections.filter(({ visible, place }) => visible && place === "libre");
  return [...(interne ? [] : [tete, vide()]), ...suite, ...(libres.length ? [pleine(libres), vide()] : [])];
}

/** Ordre de lecture sur une seule colonne : les petites rubriques de la colonne latérale se partagent les lignes du bas. */
function enFile(sections: Section[]) {
  const visibles = sections.filter(({ visible }) => visible);
  const enBas = visibles.filter(({ place }) => place === "cote" || place === "libre");
  const serrees = enBas.map((section) => (section.elements.length > 1 ? section : { ...section, largeur: 2 }));
  return [...visibles.filter((section) => !enBas.includes(section)), ...serrees];
}

const SANS_MARGE = { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 };

/** Sans fond de couleur, le CV devient un document ordinaire avec ses marges, plus simple à reprendre dans Word. */
function mettreEnPage(cv: CvDocument, style: StyleWord): ISectionOptions {
  const size = { width: PAGE.largeur, height: PAGE.hauteur };
  const colonnes = ["gauche", "droite"].includes(style.disposition);
  if (colonnes || fondDe(style.entete, style.teinte)) return { properties: { page: { size, margin: SANS_MARGE } }, children: composer(cv, style) };
  const { haut, gauche, droite } = marges(style, "corps", MARGE * 0.7);
  const encre = { utile: PAGE.largeur - gauche - droite };
  const margin = { ...SANS_MARGE, top: haut, bottom: MARGE * 0.7, left: gauche, right: droite };
  return { properties: { page: { size, margin } }, children: [...enTete(cv, style, encre), ...enRangees(style)(enFile(cv.sections), encre), vide()] };
}

/** CV en Word : mêmes textes, couleurs, tailles et colonnes, avec les polices présentes sur la plupart des ordinateurs. */
export function creerWord(cv: CvDocument, echelle = 1) {
  const [nom, titre] = [cv.entete.nom, cv.entete.titre].map(brut);
  const style = { ...completer(cv.style), echelle };
  const document = { run: { font: police(style.police), size: demiPoints(TAILLES.dates, style) } };
  const reglages = { numbering: numerotation(style), styles: { default: { document } } };
  return Packer.toBlob(new Document({ creator: nom, title: `${titre}, ${nom}`, ...reglages, sections: [mettreEnPage(cv, style)] }));
}
