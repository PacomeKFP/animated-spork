import { useCallback, useEffect, useState } from "react";
import { appeler } from "@/lib/session";
import type { Theme } from "@/lib/styles";

export const ETAPES = { lecture: "Lecture du CV", offres: "Recherche des offres", metiers: "Parcours et métiers", textes: "Textes sur mesure" };
/** « accueil » : l'espace attend que la personne se présente. */
export type Etape = keyof typeof ETAPES | "pret" | "erreur" | "accueil";
export type Etat = { etape: Etape; detail: string; fait: number; total: number; date: number; depuis?: number };
export type Personne = { cle: string; nom: string; quete: string; jeton: string; offres: number; postulees: number; etat: Etat };
export type Plateforme = {
  cle: string;
  genre: "catalogue" | "recherche" | "cle";
  nom: string;
  site: string;
  volume: number | null;
  lues: number;
  active: boolean;
  identifiant: string;
  secret: string;
  ouverte: boolean;
};
export type Plateformes = { ouvertes: Plateforme[]; fermees: string[]; date: number | null };
export type Ia = { moteur: "interne" | "api"; adresse: string; modele: string; cle: string; cle_presente: boolean; maximum: number };
export type Formulaires = { sites: number; pages: number; champs: number };
export type Tableau = { personnes: Personne[]; plateformes: Plateformes; ia: Ia; themes: Theme[]; rythme: string; formulaires: Formulaires };

const RYTHME = 2500;
export const enCours = ({ etape }: Etat) => etape in ETAPES;

export function useTableau() {
  const [tableau, setTableau] = useState<Tableau | null>(null);
  const [erreur, setErreur] = useState("");
  const recharger = useCallback(
    () =>
      appeler<Tableau>("/api/admin").then(setTableau, (echec: Error) => {
        setErreur(echec.message);
      }),
    [],
  );
  const actif = tableau?.personnes.some(({ etat }) => enCours(etat));
  useEffect(() => {
    recharger();
    if (!actif) return;
    const rythme = setInterval(recharger, RYTHME);
    return () => clearInterval(rythme);
  }, [recharger, actif]);
  return { tableau, erreur, recharger };
}

export function useAction() {
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState("");
  const lancer = async (action: () => Promise<string>) => {
    setOccupe(true);
    setMessage("");
    setMessage(await action().catch((echec: Error) => echec.message));
    setOccupe(false);
  };
  return { occupe, message, lancer };
}
