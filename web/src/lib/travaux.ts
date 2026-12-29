import { useSyncExternalStore } from "react";

type Travail = { occupe: boolean; depuis: number; message: string };

const REPOS: Travail = { occupe: false, depuis: 0, message: "" };
const travaux = new Map<string, Travail>();
const abonnes = new Set<() => void>();

const lire = (cle: string) => travaux.get(cle) ?? REPOS;

function poser(cle: string, travail: Travail) {
  travaux.set(cle, travail);
  for (const prevenir of abonnes) prevenir();
}

function abonner(prevenir: () => void) {
  abonnes.add(prevenir);
  return () => abonnes.delete(prevenir);
}

/** Tâche longue suivie hors de l'écran qui l'a lancée : son état se retrouve en revenant sur la page. */
export function useTravail(cle: string) {
  const travail = useSyncExternalStore(abonner, () => lire(cle));
  const lancer = async (action: () => Promise<string>) => {
    if (lire(cle).occupe) return;
    const depuis = Date.now();
    poser(cle, { occupe: true, depuis, message: "" });
    const message = await action().catch((echec: Error) => echec.message);
    poser(cle, { occupe: false, depuis, message });
  };
  return { ...travail, lancer };
}
