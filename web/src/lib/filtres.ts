import { estStage, type Offre } from "@/lib/donnees";
import type { Statut, Suivi } from "@/lib/suivi";

const simplifier = (texte: string) =>
  texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const enFrance = ({ pays }: Offre) => !pays || pays === "France";
const FRANCILIENS = ["75", "77", "78", "91", "92", "93", "94", "95"];
const francilienne = ({ lieu, departement }: Offre) => (departement ? FRANCILIENS.includes(departement) : simplifier(lieu).includes("ile-de-france"));

type Choix = Record<string, { nom: string; garde: (offre: Offre) => boolean }>;

export const CONTRATS: Choix = {
  tous: { nom: "Tous les contrats", garde: () => true },
  stage: { nom: "Stages", garde: estStage },
  emploi: { nom: "Emplois et alternances", garde: (offre) => !estStage(offre) },
};

export const LIEUX: Choix = {
  tous: { nom: "Tous les lieux", garde: () => true },
  idf: { nom: "Île-de-France", garde: francilienne },
  regions: { nom: "Autres régions", garde: (offre) => enFrance(offre) && !francilienne(offre) },
  etranger: { nom: "Étranger", garde: (offre) => !enFrance(offre) },
};

export const OPTIONS: Choix = {
  simple: { nom: "Candidature simplifiée", garde: ({ simplifiee }) => simplifiee },
  anglais: { nom: "Anglais accessible", garde: ({ notes }) => notes[3] >= 3 },
  urgent: { nom: "Clôture sous 7 jours", garde: ({ joursRestants }) => joursRestants >= 0 && joursRestants <= 7 },
  contact: { nom: "Contact identifié", garde: ({ contacts }) => contacts.liste.length > 0 },
};

export const TRIS = { score: "Affinité", cloture: "Date de clôture", entreprise: "Entreprise" };
export type Tri = keyof typeof TRIS;

const COMPARER: Record<Tri, (a: Offre, b: Offre) => number> = {
  score: (a, b) => b.score - a.score,
  cloture: (a, b) => (a.expire ?? "9").localeCompare(b.expire ?? "9"),
  entreprise: (a, b) => a.entreprise.localeCompare(b.entreprise, "fr"),
};

export type Recherche = { texte: string; statut: Statut | ""; famille: string; contrat: string; lieu: string; options: string[]; tri: Tri };
export const RECHERCHE_VIDE: Recherche = { texte: "", statut: "", famille: "", contrat: "tous", lieu: "tous", options: [], tri: "score" };

export function chercher(offres: Offre[], recherche: Recherche, suivi: Suivi) {
  const mots = simplifier(recherche.texte).split(/\s+/).filter(Boolean);
  const regles = [
    CONTRATS[recherche.contrat].garde,
    LIEUX[recherche.lieu].garde,
    ...recherche.options.map((cle) => OPTIONS[cle].garde),
    ({ famille }: Offre) => !recherche.famille || famille === recherche.famille,
    ({ id }: Offre) => !recherche.statut || (suivi[id] ?? "etudier") === recherche.statut,
    ({ titre, entreprise, lieu, description }: Offre) => {
      const contenu = simplifier(`${titre} ${entreprise} ${lieu} ${description}`);
      return mots.every((mot) => contenu.includes(mot));
    },
  ];
  return offres.filter((offre) => regles.every((regle) => regle(offre))).sort(COMPARER[recherche.tri]);
}

export const NIVEAUX = [
  { nom: "À viser en priorité", minimum: 75 },
  { nom: "À tenter", minimum: 55 },
  { nom: "Plus éloignées", minimum: 0 },
];

export const niveau = ({ score }: Offre) => NIVEAUX.findIndex(({ minimum }) => score >= minimum);
