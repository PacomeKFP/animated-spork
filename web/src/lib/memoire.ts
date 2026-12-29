import { useMemo, useSyncExternalStore } from "react";

export type Fiche = { json: string; date: number };
type Sauvegarde = "appareil" | "compte" | "erreur";

let prefixe = "";
export const fiches = new Map<string, Fiche>();
const abonnes = new Set<() => void>();
let relayer = (_cle: string) => {};
let sauvegarde: Sauvegarde = "appareil";

export function prevenir() {
  for (const abonne of abonnes) abonne();
}

export function annoncer(etat: Sauvegarde) {
  sauvegarde = etat;
  prevenir();
}

export function poser(cle: string, fiche: Fiche) {
  fiches.set(cle, fiche);
  try {
    localStorage.setItem(prefixe + cle, JSON.stringify(fiche));
  } catch {
    if (sauvegarde === "appareil") sauvegarde = "erreur";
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
  return [...fiches].filter(([cle, { date }]) => date > (distantes[cle]?.date ?? 0)).map(([cle]) => cle);
}

export function ecrire(cle: string, valeur: unknown) {
  poser(cle, { json: JSON.stringify(valeur), date: Date.now() });
  relayer(cle);
  prevenir();
}

export function lireFiche<T>(cle: string, defaut: T): T {
  const fiche = fiches.get(cle);
  return fiche ? JSON.parse(fiche.json) : defaut;
}

function abonner(abonne: () => void) {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

export function useFiche<T>(cle: string, defaut: T): [T, (valeur: T) => void] {
  const json = useSyncExternalStore(abonner, () => fiches.get(cle)?.json);
  const valeur = useMemo(() => (json === undefined ? defaut : JSON.parse(json)), [json, defaut]);
  return [valeur, (nouvelle) => ecrire(cle, nouvelle)];
}

export const useSauvegarde = () => useSyncExternalStore(abonner, () => sauvegarde);
