import type { CSSProperties } from "react";
import { famille, type Police } from "@/lib/polices";

export const ROLES = {
  nom: "le nom",
  titre: "le métier visé",
  disponibilite: "la disponibilité",
  coordonnees: "les coordonnées",
  rubrique: "les titres de rubrique",
  intitule: "les intitulés",
  dates: "les dates",
  lieu: "les lieux",
  texte: "les paragraphes",
  puces: "les listes à puces",
};
export const ALIGNEMENTS = { gauche: "À gauche", centre: "Centré", droite: "À droite", justifie: "Justifié" };

export type Role = keyof typeof ROLES;
export type Alignement = keyof typeof ALIGNEMENTS;
export type Puce = Partial<{ signe: string; x: number; y: number; taille: number; couleur: string }>;
/** Forme dessinée, en points. */
export type Trace = { d: string; fond?: string; bord?: string; epais?: number };
export type Lettre = Partial<{
  police: Police;
  taille: number;
  couleur: string;
  fond: string;
  gras: boolean;
  demi: boolean;
  italique: boolean;
  souligne: boolean;
  capitales: boolean;
  approche: number;
  interligne: number;
  aligne: Alignement;
  avant: number;
  apres: number;
  entre: number;
  retrait: number;
  dx: number;
  dy: number;
  filet: string;
  epais: number;
  ecart: number;
  puce: Puce;
  traces: Trace[];
}>;
export type Reglages = Record<string, Lettre>;

const CALAGES: Record<Alignement, [CSSProperties["textAlign"], string]> = {
  gauche: ["left", "flex-start"],
  centre: ["center", "center"],
  droite: ["right", "flex-end"],
  justifie: ["justify", "flex-start"],
};

/** Les tailles sont en points sur une page A4 et suivent la largeur affichée. */
export const points = (valeur?: number) => (valeur === undefined ? undefined : `calc(var(--pt) * ${valeur})`);
const selon = <T>(choix: boolean | undefined, oui: T, non: T) => (choix === undefined ? undefined : choix ? oui : non);

const ecrire = ({ police, taille, couleur, gras, demi, italique, souligne, capitales, approche, interligne }: Lettre): CSSProperties => ({
  fontFamily: police && famille(police),
  fontSize: points(taille),
  color: couleur,
  fontWeight: selon(gras, demi ? 600 : 700, 400),
  fontStyle: selon(italique, "italic", "normal"),
  textDecoration: selon(souligne, "underline", "none"),
  textTransform: selon(capitales, "uppercase", "none"),
  letterSpacing: approche === undefined ? undefined : `${approche}em`,
  ...(approche && { "--approche": `${approche}em` }),
  lineHeight: interligne,
});

const caler = ({ aligne, retrait }: Lettre): CSSProperties => ({
  textAlign: aligne && CALAGES[aligne][0],
  justifyContent: aligne && CALAGES[aligne][1],
  paddingLeft: points(retrait),
});

const poser = ({ avant, apres, entre, dx, dy, fond, filet, epais = 0.75, ecart = 1 }: Lettre) => ({
  marginTop: points(avant),
  marginBottom: points(apres),
  "--entre": points(entre),
  background: fond,
  ...(dx || dy ? { position: "relative", left: points(dx), top: points(dy) } : {}),
  ...(filet && { borderBottom: `${points(epais)} solid ${filet}`, paddingBottom: points(ecart) }),
});

const pointer = ({ x, y, taille, couleur }: Puce) => ({
  "--puce-x": points(x),
  "--puce-y": points(y),
  "--puce-taille": points(taille),
  "--puce-couleur": couleur,
});

const nettoyer = (style: object) => Object.fromEntries(Object.entries(style).filter(([, valeur]) => valeur !== undefined)) as CSSProperties;

/** Place d'un bloc dans la page. */
export const enBloc = (lettre: Lettre = {}) => nettoyer(poser(lettre));
/** Écriture d'une ligne ou d'un paragraphe. */
export const enLigne = (lettre: Lettre = {}) => nettoyer({ ...ecrire(lettre), ...caler(lettre), ...pointer(lettre.puce ?? {}) });
export const enCss = (lettre: Lettre = {}) => ({ ...enLigne(lettre), ...enBloc(lettre) });
