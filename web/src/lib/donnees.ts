import type { Cv } from "@/lib/cv";
import type { Theme } from "@/lib/styles";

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
export type Conseil = { constat: string; action: string };
export type Offre = Annonce & Analyse & { score: number; joursRestants: number; contacts: Contact[] };
export type Profil = { cle: string; nom: string; quete: string; points: Conseil[]; cv: Cv | null; offres: Offre[]; themes: Theme[] };
export type Contenu = Omit<Profil, "cle" | "offres" | "themes"> & { offres: Annonce[]; analyses: Record<string, Analyse>; contacts: Record<string, Contact[]> };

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

function completer(annonce: Annonce, analyse: Analyse, contacts: Record<string, Contact[]>): Offre {
  return {
    ...annonce,
    ...analyse,
    titre: epurer(annonce.titre),
    entreprise: nommer(annonce.entreprise),
    score: noter(analyse.notes),
    joursRestants: annonce.expire ? joursAvant(annonce.expire) : Number.POSITIVE_INFINITY,
    contacts: contacts[annonce.entreprise] ?? [],
  };
}

export function construire(cle: string, themes: Theme[], { nom, quete, points, cv, offres, analyses, contacts }: Contenu): Profil {
  const completes = offres.filter(({ id }) => analyses[id.slice(0, 8)]).map((annonce) => completer(annonce, analyses[annonce.id.slice(0, 8)], contacts));
  return { cle, nom, quete, points, cv, themes, offres: completes.sort((a, b) => b.score - a.score) };
}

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
