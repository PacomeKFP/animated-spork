import { estStage, type Offre } from "@/lib/donnees";
import type { Reglages } from "@/lib/lettre";
import { BASE, type Style } from "@/lib/styles";

type Vise = Pick<Offre, "famille" | "profil" | "titre_cv" | "cles" | "contrat" | "ordre">;
type Etape = { titre: string; lieu: string; dates: string };
type Projet = { titre: string; lignes: string[] };
type Famille = { nom: string; profil?: string; experiences: Record<string, string[]>; projets: Projet[]; competences: string[] };

export type Cv = {
  identite: { nom: string; lieu: string; telephone: string; email: string; linkedin: string };
  disponibilite: { stage: string; emploi: string };
  experiences: { cle: string; poste: string; lieu: string; dates: string }[];
  formation: Etape[];
  certifications: string[];
  langues: string[];
  atouts: string;
  competences: Record<string, { titre: string; texte: string }>;
  familles: Record<string, Famille>;
};

export const FORMES = {
  texte: { nom: "Texte simple", titre: false, dates: false, puces: false },
  liste: { nom: "Liste à puces", titre: false, dates: false, puces: true },
  notions: { nom: "Titre et texte", titre: true, dates: false, puces: false },
  parcours: { nom: "Parcours daté", titre: true, dates: true, puces: true },
};

export type Forme = keyof typeof FORMES;
/** Une ligne commençant par une tabulation n'a pas de puce ; « droite » complète la ligne qui ne porte pas les dates. */
export type Element = Etape & { id: string; lignes: string[]; droite?: string; reglages?: Reglages };
export const NUE = "\t";
export type Place = "corps" | "cote" | "large" | "libre";
export type Cadre = { x: number; y: number; l: number; fond?: string; bord?: string };
/** Largeur en sixièmes de la zone, colonnes pour répartir le contenu, ou 0 pour tout mettre sur une ligne ; « grille » donne la largeur exacte des premières colonnes, en points. */
type Presentation = { largeur?: number; colonnes?: number; grille?: number[]; cadre?: Cadre; reglages?: Reglages };
export type Section = Presentation & { id: string; titre: string; forme: Forme; place: Place; visible: boolean; elements: Element[] };
export type ChampEntete = "titre" | "nom" | "disponibilite" | "coordonnees";
export type Entete = Record<Exclude<ChampEntete, "coordonnees">, string> & {
  coordonnees: string[];
  photo: string;
  photoGauche?: boolean;
  /** Place exacte de la photo d'un CV importé, en points depuis le coin de l'en-tête. */
  cadre?: { x: number; y: number; l: number; h: number; rond: boolean };
  rangs?: ChampEntete[][];
  reglages?: Reglages;
};
export type CvDocument = { entete: Entete; sections: Section[]; style: Style };

export const CADRE: Cadre = { x: 55, y: 8, l: 34 };
export const RANGS: ChampEntete[][] = [["titre"], ["nom", "disponibilite"], ["coordonnees"]];
export const SAUT = "\n";
const VIERGE = { titre: "", lieu: "", dates: "", lignes: [] };

export const creerElement = (contenu: Partial<Element> = {}): Element => ({ ...VIERGE, id: crypto.randomUUID().slice(0, 8), ...contenu });

export function creerSection(id: string, titre: string, forme: Forme, place: Place, elements: Partial<Element>[]): Section {
  return { id, titre, forme, place, visible: true, elements: elements.map((element, rang) => ({ ...VIERGE, id: `${id}-${rang}`, ...element })) };
}

const ranger = (lignes: string[], ordre?: number[]) => (ordre?.length === lignes.length ? ordre.map((rang) => lignes[rang]) : lignes);

function parcours(cv: Cv, offre: Vise) {
  const famille = cv.familles[offre.famille];
  const experiences = cv.experiences.map(({ cle, poste, lieu, dates }) => ({
    titre: poste,
    lieu,
    dates,
    lignes: ranger(famille.experiences[cle], offre.ordre?.[cle]),
  }));
  return [
    creerSection("profil", "Profil", "texte", "corps", [{ lignes: [offre.profil] }]),
    creerSection("experiences", "Expériences professionnelles", "parcours", "corps", experiences),
    creerSection("projets", "Projets", "parcours", "corps", famille.projets),
    creerSection("formation", "Formation", "parcours", "corps", cv.formation),
  ];
}

function complements(cv: Cv, offre: Vise) {
  const competences = offre.cles.map((cle) => ({ titre: cv.competences[cle].titre, lignes: [cv.competences[cle].texte] }));
  return [
    creerSection("competences", "Compétences", "notions", "cote", competences),
    creerSection("certifications", "Certifications", "texte", "cote", [{ lignes: cv.certifications }]),
    creerSection("langues", "Langues", "texte", "cote", [{ lignes: cv.langues }]),
    creerSection("atouts", "Atouts", "texte", "cote", [{ lignes: [cv.atouts] }]),
  ].filter(({ elements }) => elements.some(({ lignes }) => lignes.join("")));
}

export function composer(cv: Cv, offre: Vise, style: Style | null): CvDocument {
  const { nom, lieu, telephone, email, linkedin } = cv.identite;
  const disponibilite = cv.disponibilite[estStage(offre) ? "stage" : "emploi"];
  return {
    entete: { titre: offre.titre_cv, nom, disponibilite, coordonnees: [lieu, telephone, email, linkedin], photo: "" },
    sections: [...parcours(cv, offre), ...complements(cv, offre)],
    style: style ?? BASE,
  };
}

export function composerPrincipal(cv: Cv, style: Style | null): CvDocument {
  const [famille, { nom, profil }] = Object.entries(cv.familles)[0];
  return composer(cv, { famille, profil: profil ?? "", titre_cv: nom, cles: Object.keys(cv.competences), contrat: "stage" }, style);
}

export const nommerFichier = (nom: string, entreprise: string) => `CV_${nom}_${entreprise}`.replace(/[^\p{L}\p{N}]+/gu, "_");
