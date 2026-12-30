import { useSyncExternalStore } from "react";

export type Fiche = { json: string; date: number };
type Sauvegarde = "attente" | "appareil" | "compte" | "erreur";

const REPOS = 600;
let prefixe = "";
export const fiches = new Map<string, Fiche>();
const valeurs = new Map<string, unknown>();
const enAttente = new Map<string, number>();
const abonnes = new Set<() => void>();
let relayer = (_cle: string) => {};
let sauvegarde: Sauvegarde = "appareil";

export function prevenir() {
  for (const abonne of abonnes) abonne();
}

export function annoncer(etat: Sauvegarde) {
  sauvegarde = enAttente.size ? "attente" : etat;
  prevenir();
}

function poser(cle: string, fiche: Fiche) {
  fiches.set(cle, fiche);
  try {
    localStorage.setItem(prefixe + cle, JSON.stringify(fiche));
  } catch {
    if (sauvegarde !== "compte") sauvegarde = "erreur";
  }
}

export function brancher(relais: typeof relayer) {
  relayer = relais;
  annoncer("compte");
}

function relire() {
  try {
    for (const cle of Object.keys(localStorage).filter((nom) => nom.startsWith(prefixe)))
      fiches.set(cle.slice(prefixe.length), JSON.parse(localStorage.getItem(cle) ?? ""));
  } catch {
    sauvegarde = "erreur";
  }
}

export function ouvrir(personne: string, distantes: Record<string, Fiche>) {
  prefixe = `candidatures:${personne}:`;
  relire();
  for (const [cle, fiche] of Object.entries(distantes)) if (fiche.date > (fiches.get(cle)?.date ?? 0)) poser(cle, fiche);
  valeurs.clear();
  return [...fiches].filter(([cle, { date }]) => date > (distantes[cle]?.date ?? 0)).map(([cle]) => cle);
}

/** Notes changées ailleurs, par un autre appareil ou un agent, pendant que l'espace est ouvert. */
export function accueillir(distantes: Record<string, Fiche>) {
  for (const [cle, fiche] of Object.entries(distantes)) {
    if (enAttente.has(cle) || fiche.date <= (fiches.get(cle)?.date ?? 0)) continue;
    poser(cle, fiche);
    valeurs.delete(cle);
  }
  prevenir();
}

function sauver(cle: string) {
  clearTimeout(enAttente.get(cle));
  enAttente.delete(cle);
  poser(cle, { json: JSON.stringify(valeurs.get(cle)), date: Date.now() });
  relayer(cle);
}

export const vider = () => [...enAttente.keys()].forEach(sauver);

export function ecrire(cle: string, valeur: unknown) {
  valeurs.set(cle, valeur);
  clearTimeout(enAttente.get(cle));
  enAttente.set(
    cle,
    window.setTimeout(() => sauver(cle), REPOS),
  );
  annoncer("attente");
}

export function lireFiche<T>(cle: string, defaut: T): T {
  const fiche = fiches.get(cle);
  if (!valeurs.has(cle) && !fiche) return defaut;
  if (!valeurs.has(cle) && fiche) valeurs.set(cle, JSON.parse(fiche.json));
  return valeurs.get(cle) as T;
}

function abonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

export function useFiche<T>(cle: string, defaut: T): [T, (valeur: T) => void] {
  const valeur = useSyncExternalStore(abonner, () => lireFiche(cle, defaut));
  return [valeur, (nouvelle) => ecrire(cle, nouvelle)];
}

export const useSauvegarde = () => useSyncExternalStore(abonner, () => sauvegarde);
