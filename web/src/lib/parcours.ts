import type { Fait, Recit } from "@/lib/donnees";
import { joindreCv } from "@/lib/importation";
import { appeler, signaler } from "@/lib/session";

/** Mêmes thèmes que `serveur/recits.py`. */
export const THEMES: Record<string, string> = {
  identite: "Identité et coordonnées",
  situation: "Situation et disponibilité",
  recherche: "Ce que je cherche",
  motivations: "Motivations",
  experience: "Expériences et projets",
  formation: "Études",
  competences: "Compétences et outils",
  langues: "Langues",
  preferences: "À mettre en avant ou à taire",
  autre: "Autres informations",
};
export const ORIGINES: Record<Recit["origine"], string> = { ecrit: "Écrit", dicte: "Dicté", agent: "Ajouté par ton agent" };

/** Nouvelle recherche à partir d'un texte, d'un CV ou des deux. */
export async function repartir(objectif: string, fichier?: File) {
  const formulaire = new FormData();
  formulaire.set("objectif", objectif);
  if (fichier) await joindreCv(formulaire, fichier);
  await appeler("/api/moi/depart", "POST", formulaire);
  await signaler();
}

export async function raconter(texte: string) {
  await appeler("/api/moi/recits", "POST", { texte });
  await signaler();
}

export async function corriger({ id }: Recit, faits: Fait[]) {
  await appeler(`/api/moi/recits/${id}`, "PUT", faits);
  await signaler();
}

export async function oublier({ id }: Recit) {
  await appeler(`/api/moi/recits/${id}`, "DELETE");
  await signaler();
}
