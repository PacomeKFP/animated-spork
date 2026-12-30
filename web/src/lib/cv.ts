import type { Reglages } from "@/lib/lettre";
import type { Style } from "@/lib/styles";

type Etape = { titre: string; lieu: string; dates: string };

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
  /** Les deux formules proposées par l'IA : l'offre choisit entre elles tant que la personne n'a rien écrit d'autre. */
  disponibilites?: Record<"stage" | "emploi", string>;
  photo: string;
  photoGauche?: boolean;
  /** Place exacte de la photo d'un CV importé, en points depuis le coin de l'en-tête. */
  cadre?: { x: number; y: number; l: number; h: number; rond: boolean };
  rangs?: ChampEntete[][];
  reglages?: Reglages;
};
/** « propre » : la personne a écrit elle-même le titre et le profil, repris de son fichier. */
export type CvDocument = { entete: Entete; sections: Section[]; style: Style; propre?: boolean };

export const CADRE: Cadre = { x: 55, y: 8, l: 34 };
export const RANGS: ChampEntete[][] = [["titre"], ["nom", "disponibilite"], ["coordonnees"]];
export const SAUT = "\n";
const VIERGE = { titre: "", lieu: "", dates: "", lignes: [] };

export const creerElement = (contenu: Partial<Element> = {}): Element => ({ ...VIERGE, id: crypto.randomUUID().slice(0, 8), ...contenu });

export function creerSection(id: string, titre: string, forme: Forme, place: Place, elements: Partial<Element>[]): Section {
  return { id, titre, forme, place, visible: true, elements: elements.map((element, rang) => ({ ...VIERGE, id: `${id}-${rang}`, ...element })) };
}

/** Tous les textes du CV, liens compris. */
export const listerTextes = ({ entete, sections }: CvDocument) => [
  ...entete.coordonnees,
  ...sections.flatMap(({ elements }) => elements.flatMap(({ titre, lieu, dates, lignes }) => [titre, lieu, dates, ...lignes])),
];

export const nommerFichier = (nom: string, entreprise: string) => `CV_${nom}_${entreprise}`.replace(/[^\p{L}\p{N}]+/gu, "_");
