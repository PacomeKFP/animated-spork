import type { Etat } from "@/lib/admin";
import { themeImporte } from "@/lib/apparence";
import type { Cv } from "@/lib/cv";
import type { Fiche } from "@/lib/memoire";
import type { Style, Theme } from "@/lib/styles";

type Annonce = {
  id: string;
  titre: string;
  entreprise: string;
  contrat: string | null;
  lieu: string;
  departement?: string;
  source?: string;
  apercu?: boolean;
  pays: string | null;
  debut: string | null;
  salaire: string | null;
  teletravail: string | null;
  simplifiee: boolean;
  expire: string | null;
  url: string;
  description: string;
};

export type Tache = { etape: "encours" | "fait" | "echec"; depuis: number };

type Analyse = {
  notes: number[];
  verdict: string;
  famille: string;
  titre_cv: string;
  profil: string;
  cles: string[];
  forces: string[];
  vigilance: string[];
  presents: string[];
  absents: string[];
  message: string;
  redige?: boolean;
  ordre?: Record<string, number[]>;
};

export type Contact = { nom: string; role: string; type: "recrutement" | "equipe" | "stage"; lien: string };
export type Offre = Annonce & Analyse & { tache?: Tache; score: number; joursRestants: number; contacts: Contact[] };
export type Profil = { cle: string; nom: string; quete: string; cv: Cv | null; offres: Offre[]; themes: Theme[]; style: Style | null; derniere: number };
export type Contenu = Omit<Profil, "cle" | "offres" | "themes" | "style" | "derniere"> & {
  offres: Annonce[];
  analyses: Record<string, Analyse>;
  contacts: Record<string, Contact[]>;
};

export const CRITERES = [
  { nom: "Missions", poids: 30 },
  { nom: "Compétences", poids: 25 },
  { nom: "Niveau d'études", poids: 15 },
  { nom: "Anglais", poids: 15 },
  { nom: "Lieu et dates", poids: 15 },
];

const JOUR = 86_400_000;
const epurer = (titre: string) =>
  titre
    .replace(/\s*[-–]?\s*\(?\b[FHM]\s?\/\s?[FHMD](\s?\/\s?[XD])?\b\)?/gi, "")
    .replace(/^stage\s*[-–:]\s*/i, "")
    .replace(/\s*[-–]\s*stage\s*[-–]?\s*$/i, "")
    .replace(/[\s\-–:(]+$/, "")
    .trim();

const nommer = (entreprise: string) =>
  /^[A-Z]{4,} [A-Z ]+$/.test(entreprise) ? entreprise.toLowerCase().replace(/\b[a-z]/g, (lettre) => lettre.toUpperCase()) : entreprise;

const noter = (notes: number[]) => Math.round(notes.reduce((total, note, i) => total + (note / 4) * CRITERES[i].poids, 0));

function joursAvant(date: string) {
  const [annee, mois, jour] = date.split("-").map(Number);
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  return Math.round((new Date(annee, mois - 1, jour).getTime() - aujourdhui.getTime()) / JOUR);
}

function completer(annonce: Annonce, analyse: Analyse, contacts: Record<string, Contact[]>, tache?: Tache): Offre {
  return {
    ...annonce,
    ...analyse,
    tache,
    titre: epurer(annonce.titre),
    entreprise: nommer(annonce.entreprise),
    score: noter(analyse.notes),
    joursRestants: annonce.expire ? joursAvant(annonce.expire) : Number.POSITIVE_INFINITY,
    contacts: contacts[annonce.entreprise] ?? [],
  };
}

export type Espace = {
  cle: string;
  etat: Etat;
  contenu: Contenu | null;
  notes: Record<string, Fiche>;
  themes: Theme[];
  style: Style | null;
  textes: Record<string, Tache>;
};

export function construire({ cle, themes, style, textes, etat }: Espace, { nom, quete, cv, offres, analyses, contacts }: Contenu): Profil {
  const completes = offres.flatMap((annonce) => {
    const court = annonce.id.slice(0, 8);
    return analyses[court] ? [completer(annonce, analyses[court], contacts, textes[court])] : [];
  });
  const proposes = [...themeImporte(style), ...themes.map((theme) => ({ ...theme, genre: "Partagés" }))];
  return { cle, nom, quete, cv, themes: proposes, style, derniere: etat.depuis ?? 0, offres: completes.sort((a, b) => b.score - a.score) };
}

const DELAI = 900;
export const estEnCours = ({ etape, depuis }: Tache) => etape === "encours" && Date.now() / 1000 - depuis < DELAI;
export const enRedaction = ({ tache }: Offre) => !!tache && estEnCours(tache);

export const situer = ({ lieu, departement, pays }: Offre) => {
  const ville = lieu.split(",")[0].replace(/\s*\(\w+\)$/, "") || (pays ?? "");
  return departement && ville ? `${ville} (${departement})` : ville;
};

export const estStage = ({ contrat }: Pick<Offre, "contrat">) => /stage/i.test(contrat ?? "stage");

export function cloture({ joursRestants }: Offre) {
  if (joursRestants === Number.POSITIVE_INFINITY) return "";
  if (joursRestants < 0) return "Clôturée";
  if (joursRestants === 0) return "Clôture aujourd'hui";
  return joursRestants === 1 ? "Clôture demain" : `Clôture dans ${joursRestants} jours`;
}
