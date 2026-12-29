import { useState } from "react";
import type { CvDocument } from "@/lib/cv";
import { ecrire, lireFiche, useFiche } from "@/lib/memoire";

export type Dossier = { cle: string; nom: string };
export const PRINCIPAL: Dossier = { cle: "cv-base", nom: "CV principal" };
const AUCUN: Dossier[] = [];

export function useClasseur(propose: CvDocument) {
  const [autres, enregistrer] = useFiche("mes-cv", AUCUN);
  const [choisi, choisir] = useState(PRINCIPAL.cle);
  const liste = [PRINCIPAL, ...autres];
  const actif = liste.find(({ cle }) => cle === choisi) ?? PRINCIPAL;
  const creer = (nom: string) => {
    const cle = `cv-libre-${crypto.randomUUID().slice(0, 8)}`;
    ecrire(cle, structuredClone(lireFiche<CvDocument | null>(actif.cle, null) ?? propose));
    enregistrer([...autres, { cle, nom }]);
    choisir(cle);
  };
  const supprimer = (cle: string) => {
    enregistrer(autres.filter((autre) => autre.cle !== cle));
    choisir(PRINCIPAL.cle);
  };
  return { liste, actif, choisir, creer, supprimer };
}

export type Classeur = ReturnType<typeof useClasseur>;
