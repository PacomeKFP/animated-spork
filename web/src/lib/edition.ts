import { useMemo } from "react";
import { adapter } from "@/lib/adapter";
import { PRINCIPAL } from "@/lib/classeur";
import { conserver } from "@/lib/conserver";
import type { CvDocument, Element, Entete, Section } from "@/lib/cv";
import { estStage, type Offre, type Profil } from "@/lib/donnees";
import { consigner, type Etat, lirePile, voyager } from "@/lib/historique";
import { ecrire, lireFiche, useFiche } from "@/lib/memoire";
import type { Style, Theme } from "@/lib/styles";

type Contrat = "stage" | "emploi";
export type Commun = {
  entete?: Pick<Entete, "nom" | "coordonnees" | "photo" | "photoGauche" | "rangs" | "reglages">;
  disponibilite?: Partial<Record<Contrat, string>>;
  sections?: Section[];
  style?: Style;
};
export type Recette = (cv: CvDocument) => void;
export type Modifier = (recette: Recette) => void;

export const nature = (offre: Offre): Contrat => (estStage(offre) ? "stage" : "emploi");

export function dansSection(id: string, recette: (section: Section) => void): Recette {
  return ({ sections }) => sections.filter((section) => section.id === id).forEach(recette);
}

export const dansElement = (section: string, id: string, recette: (element: Element) => void) =>
  dansSection(section, ({ elements }) => elements.filter((element) => element.id === id).forEach(recette));

export function deplacer<T>(liste: T[], rang: number, pas: number) {
  if (rang + pas < 0 || rang + pas >= liste.length) return;
  liste.splice(rang + pas, 0, ...liste.splice(rang, 1));
}

function fusionner(cv: CvDocument, commun: Commun, contrat?: Contrat): CvDocument {
  const partagees = commun.sections ?? [];
  const disponibilite = (contrat ? commun.disponibilite?.[contrat] : Object.values(commun.disponibilite ?? {})[0]) ?? cv.entete.disponibilite;
  return {
    ...cv,
    entete: { ...cv.entete, ...commun.entete, disponibilite },
    style: commun.style ?? cv.style,
    sections: [
      ...cv.sections.map((section) => partagees.find(({ id }) => id === section.id) ?? section),
      ...partagees.filter(({ id }) => !cv.sections.some((section) => section.id === id)),
    ],
  };
}

/** Reporte une partie d'un CV dans le CV principal et dans ceux que la personne a déjà retouchés. */
export function partager({ principal, offres }: Profil, morceau: Commun) {
  const base = lireFiche<Etat>(PRINCIPAL, null) ?? principal;
  if (base) ecrire(PRINCIPAL, fusionner(base, morceau));
  for (const offre of offres) {
    const garde = lireFiche<Etat>(`cv-${offre.id}`, null);
    if (garde) ecrire(`cv-${offre.id}`, fusionner(garde, morceau, nature(offre)));
  }
}

export function useDocument(cle: string, propose: CvDocument) {
  const [garde] = useFiche<Etat>(cle, null);
  const actions = useMemo(() => {
    const present = () => lireFiche<Etat>(cle, null);
    const poser = (etat: Etat) => {
      consigner(cle, present());
      ecrire(cle, etat);
    };
    const modifier: Modifier = (recette) => {
      const actuel = present() ?? propose;
      const copie = structuredClone(actuel);
      recette(copie);
      poser(conserver(actuel, copie));
    };
    const revenir = (sens: "passe" | "futur") => () => ecrire(cle, voyager(cle, present(), sens));
    return { modifier, annuler: revenir("passe"), refaire: revenir("futur"), reinitialiser: () => poser(null) };
  }, [cle, propose]);
  const { passe, futur } = lirePile(cle);
  return {
    cv: garde ?? propose,
    modifier: actions.modifier,
    annuler: passe.length ? actions.annuler : undefined,
    refaire: futur.length ? actions.refaire : undefined,
    reinitialiser: garde ? actions.reinitialiser : undefined,
  };
}

const AUCUNE: Record<string, string> = {};

/** CV d'une offre : adapté à partir du CV principal, ou d'un autre CV choisi comme base. */
export function useCv(profil: Profil, principal: CvDocument, offre: Offre) {
  const [bases, enregistrer] = useFiche("bases", AUCUNE);
  const cle = bases[offre.id] ?? PRINCIPAL;
  const [choisi] = useFiche<Etat>(cle, null);
  const [retouche] = useFiche<Etat>(PRINCIPAL, null);
  const source = choisi ?? retouche ?? principal;
  const propose = useMemo(() => adapter(source, offre), [source, offre]);
  const edition = useDocument(`cv-${offre.id}`, propose);
  const changerBase = (nouvelle: string) => {
    enregistrer({ ...bases, [offre.id]: nouvelle });
    edition.reinitialiser?.();
  };
  const partage = { contrat: nature(offre), themes: profil.themes, partager: (morceau: Commun) => partager(profil, morceau) };
  return { ...edition, ...partage, propose, base: choisi ? cle : PRINCIPAL, changerBase };
}

export type Edition = ReturnType<typeof useDocument> & {
  propose: CvDocument;
  contrat: Contrat;
  themes: Theme[];
  partager?: (morceau: Commun) => void;
};
