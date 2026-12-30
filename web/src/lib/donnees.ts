import type { Etat } from "@/lib/admin";
import type { CvDocument } from "@/lib/cv";
import type { Fiche } from "@/lib/memoire";
import type { Style, Theme } from "@/lib/styles";
import { completer as completerStyle } from "@/lib/themes";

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
  forces: string[];
  vigilance: string[];
  presents: string[];
  absents: string[];
  message: string;
  redige?: boolean;
  ordre?: Record<string, number[]>;
};

export type Contact = {
  id: string;
  nom: string;
  role: string;
  genre: "annonce" | "publication" | "recrutement" | "equipe";
  /** Ce qui relie la personne à l'offre. */
  preuve: string;
  lien: string;
  publication?: string;
  courriel?: string;
  /** Adresse déduite du domaine de l'entreprise, à vérifier. */
  suppose?: boolean;
};
export type Contacts = { date: number; liste: Contact[] };
export type Offre = Annonce & Analyse & { tache?: Tache; score: number; joursRestants: number; contacts: Contacts };
export type Fait = { theme: string; nom: string; valeur: string };
export type Recit = { id: string; texte: string; origine: "ecrit" | "dicte" | "agent"; date: number; etape: "lecture" | "pret" | "echec"; faits: Fait[] };
export type Question = { id: string; question: string; offre: string; date: number };
export type Etape = { site: string; titre: string; obstacle: string; date: number };
/** Accès d'un agent d'IA à l'espace, et ce qu'il y a fait : les pages de formulaire vues pour chaque offre. */
export type Agent = { adresse: string; acces: { cree: number; vu: number } | null; questions: Question[]; candidatures: Record<string, Etape[]> };
export type Profil = {
  cle: string;
  nom: string;
  quete: string;
  objectif: string;
  metiers: Record<string, string>;
  /** CV dont partent ceux des offres, avant les retouches de la personne. */
  principal: CvDocument | null;
  recits: Recit[];
  agent: Agent;
  offres: Offre[];
  themes: Theme[];
  derniere: number;
};
export type Contenu = {
  nom: string;
  quete: string;
  cv: { familles: Record<string, { nom: string }> } | null;
  offres: Annonce[];
  analyses: Record<string, Analyse>;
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

function completer(annonce: Annonce, analyse: Analyse, contacts: Contacts = { date: 0, liste: [] }, tache?: Tache): Offre {
  return {
    ...annonce,
    ...analyse,
    tache,
    titre: epurer(annonce.titre),
    entreprise: nommer(annonce.entreprise),
    score: noter(analyse.notes),
    joursRestants: annonce.expire ? joursAvant(annonce.expire) : Number.POSITIVE_INFINITY,
    contacts,
  };
}

export type Espace = {
  cle: string;
  etat: Etat;
  contenu: Contenu | null;
  notes: Record<string, Fiche>;
  themes: Theme[];
  principal: (Omit<CvDocument, "style"> & { style: Partial<Style> }) | null;
  recits: Recit[];
  contacts: Record<string, Contacts>;
  agent: Agent["acces"];
  adresse_agent: string;
  questions: Question[];
  candidatures: Agent["candidatures"];
  objectif: string;
  textes: Record<string, Tache>;
  lectures: string[];
};

const importeDe = ({ principal }: Espace, style?: Style): Theme[] =>
  style && principal?.propre ? [{ cle: "cv-importe", nom: "CV importé", genre: "CV importé", style }] : [];

export function construire(espace: Espace, { nom, quete, cv, offres, analyses }: Contenu): Profil {
  const { cle, themes, textes, etat, objectif, recits, contacts, principal: recu } = espace;
  const principal = recu && { ...recu, style: completerStyle(recu.style) };
  const completes = offres.flatMap((annonce) => {
    const court = annonce.id.slice(0, 8);
    return analyses[court] ? [completer(annonce, analyses[court], contacts[court], textes[court])] : [];
  });
  const proposes = [...importeDe(espace, principal?.style), ...themes.map((theme) => ({ ...theme, genre: "Partagés" }))];
  const agent = { adresse: espace.adresse_agent, acces: espace.agent, questions: espace.questions, candidatures: espace.candidatures };
  const metiers = Object.fromEntries(Object.entries(cv?.familles ?? {}).map(([famille, metier]) => [famille, metier.nom]));
  const commun = { cle, nom, quete, objectif, metiers, principal, recits, agent, themes: proposes, derniere: etat.depuis ?? 0 };
  return { ...commun, offres: completes.sort((a, b) => b.score - a.score) };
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
