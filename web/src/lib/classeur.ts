import type { CvDocument } from "@/lib/cv";
import { ecrire, lireFiche, useFiche } from "@/lib/memoire";

export type Dossier = { cle: string; nom: string; date?: number };
/** Le CV principal sert de base aux CV de toutes les offres. */
export const PRINCIPAL = "cv-base";
const LISTE = "mes-cv";
const AUCUN: Dossier[] = [];

const lister = () => lireFiche(LISTE, AUCUN);

export const useClasseur = () => useFiche(LISTE, AUCUN)[0];
export const lireCv = (cle: string) => lireFiche<CvDocument | null>(cle, null);
export const useCvGarde = (cle: string) => useFiche<CvDocument | null>(cle, null)[0];

/** Range une copie du CV dans « Mes CV ». */
export function garder(cv: CvDocument, nom: string) {
  const cle = `cv-libre-${crypto.randomUUID().slice(0, 8)}`;
  ecrire(cle, structuredClone(cv));
  ecrire(LISTE, [...lister(), { cle, nom, date: Date.now() }]);
  return cle;
}

export function renommer(cle: string, nom: string) {
  ecrire(
    LISTE,
    lister().map((dossier) => (dossier.cle === cle ? { ...dossier, nom } : dossier)),
  );
}

export function retirer(cle: string) {
  ecrire(
    LISTE,
    lister().filter((dossier) => dossier.cle !== cle),
  );
  ecrire(cle, null);
}

/** Le CV choisi devient le principal ; l'ancien reste dans « Mes CV ». */
export function promouvoir(cv: CvDocument, propose: CvDocument) {
  garder(lireCv(PRINCIPAL) ?? propose, "Ancien CV principal");
  ecrire(PRINCIPAL, structuredClone(cv));
}
