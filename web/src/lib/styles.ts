import type { CSSProperties } from "react";
import { DECORS } from "@/lib/decors";
import { famille, type Police } from "@/lib/polices";

export const FORMES_DE_THEME = {
  disposition: { nom: "Disposition", choix: { gauche: "Colonne à gauche", droite: "Colonne à droite", simple: "Une colonne", marge: "Titres en marge" } },
  entete: {
    nom: "En-tête",
    choix: {
      simple: "Simple",
      centre: "Centré",
      bandeau: "Bandeau plein",
      pale: "Bandeau pâle",
      trait: "Filet dessous",
      carte: "Carte",
      cote: "Dans la colonne",
    },
  },
  alignement: { nom: "Nom et titre", choix: { gauche: "À gauche", centre: "Centré" } },
  cote: { nom: "Fond de la colonne", choix: { aucun: "Aucun", trait: "Filet", pale: "Teinte pâle", plein: "Couleur pleine" } },
  titres: {
    nom: "Titres de rubrique",
    choix: {
      nu: "Simple",
      souligne: "Souligné",
      ligne: "Filet à droite",
      barre: "Barre à gauche",
      court: "Trait court",
      pastille: "Pastille",
      plein: "Bande pleine",
    },
  },
  parcours: { nom: "Parcours", choix: { simple: "Simple", frise: "Ligne de temps", dates: "Dates à gauche" } },
  competences: { nom: "Compétences", choix: { texte: "Texte", etiquettes: "Étiquettes", cartes: "Cartes" } },
  puces: { nom: "Puces", choix: { rond: "Rond", tiret: "Tiret", carre: "Carré", aucune: "Aucune" } },
  ornement: { nom: "Décor", choix: Object.fromEntries(Object.entries(DECORS).map(([cle, { nom }]) => [cle, nom])) },
  place: {
    nom: "Position du décor",
    choix: { "haut-droite": "En haut à droite", "haut-gauche": "En haut à gauche", "bas-droite": "En bas à droite", "bas-gauche": "En bas à gauche" },
  },
} as const;

export type Axe = keyof typeof FORMES_DE_THEME;
export const MESURES = {
  taille: { nom: "Taille du texte", min: 0.8, max: 1.3 },
  espace: { nom: "Espacement", min: 0.6, max: 1.5 },
  marge: { nom: "Marges", min: 0.6, max: 1.5 },
  largeur: { nom: "Largeur de la colonne", min: 0.75, max: 1.35 },
  arrondi: { nom: "Arrondis", min: 0, max: 1 },
};

export type Mesure = keyof typeof MESURES;
export type Couleurs = { teinte: string; accent: string; papier: string };
export type Style = Record<Axe, string> &
  Record<Mesure, number> &
  Couleurs & {
    modele: string;
    police: Police;
    titrage: Police;
    capitales: boolean;
    unePage: boolean;
    decorTaille: number;
    decorOpacite: number;
    decorCouleur: string;
    decorDouble: boolean;
  };
export type Theme = { cle: string; nom: string; genre: string; style: Style };

export const BASE: Style = {
  modele: "colonne",
  disposition: "gauche",
  entete: "trait",
  alignement: "gauche",
  cote: "plein",
  titres: "nu",
  parcours: "simple",
  competences: "texte",
  puces: "rond",
  ornement: "aucun",
  place: "haut-droite",
  decorTaille: 1,
  decorOpacite: 0,
  decorCouleur: "",
  decorDouble: false,
  taille: 1,
  espace: 1,
  marge: 1,
  largeur: 1,
  arrondi: 0,
  teinte: "#17525c",
  accent: "#d86f2c",
  papier: "#ffffff",
  police: "figtree",
  titrage: "figtree",
  capitales: false,
  unePage: true,
};

export const PALETTES = [
  ["Canard et orange", "#17525c", "#d86f2c"],
  ["Marine et azur", "#1f3a68", "#2f74c0"],
  ["Encre", "#1f2933", "#1f2933"],
  ["Bordeaux", "#7a2436", "#b8566a"],
  ["Forêt et ocre", "#1d5c3f", "#b7791f"],
  ["Prune et rose", "#4b2e63", "#b04a86"],
  ["Ardoise et menthe", "#3b4a5a", "#2b8a78"],
  ["Brique et sable", "#8a3b22", "#a97a3d"],
  ["Lilas et corail", "#5f5287", "#d0705c"],
  ["Sauge et terre", "#4f6549", "#a4623f"],
  ["Nuit et cuivre", "#22304a", "#b26a3c"],
  ["Rose thé", "#8d4a5c", "#c98a6b"],
].map(([nom, teinte, accent]) => ({ nom, teinte, accent }));

export function luminosite(couleur: string) {
  const [r, v, b] = [1, 3, 5].map((debut) => Number.parseInt(couleur.slice(debut, debut + 2), 16));
  return r * 0.299 + v * 0.587 + b * 0.114;
}

export const variables = ({ teinte, accent, papier, police, titrage, taille, espace, marge, largeur, arrondi }: Style) =>
  ({
    "--teinte": teinte,
    "--accent": accent,
    "--papier-cv": papier,
    "--sur-teinte": luminosite(teinte) > 160 ? "#1d2628" : "#ffffff",
    "--taille": taille,
    "--espace": espace,
    "--marge": marge,
    "--largeur": largeur,
    "--arrondi": arrondi,
    "--titrage": famille(titrage),
    fontFamily: famille(police),
  }) as CSSProperties;

export const attributs = (style: Style) => Object.fromEntries((Object.keys(FORMES_DE_THEME) as Axe[]).map((axe) => [`data-${axe}`, style[axe]]));
