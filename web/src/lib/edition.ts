import { useMemo, useRef, useState } from "react";
import { type Cv, type CvDocument, composer, type Element, type Entete, type Section } from "@/lib/cv";
import { estStage, type Offre, type Profil } from "@/lib/donnees";
import { ecrire, lireFiche, useFiche } from "@/lib/memoire";
import type { Style } from "@/lib/styles";

type Contrat = "stage" | "emploi";
export type Commun = {
  entete?: Pick<Entete, "nom" | "coordonnees" | "photo">;
  disponibilite?: Partial<Record<Contrat, string>>;
  sections?: Section[];
  style?: Style;
};
export type Recette = (cv: CvDocument) => void;
export type Modifier = (recette: Recette) => void;

const RIEN: Commun = {};
const REGROUPEMENT = 800;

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

function fusionner(cv: CvDocument, commun: Commun, contrat: Contrat): CvDocument {
  const partagees = commun.sections ?? [];
  const disponibilite = commun.disponibilite?.[contrat] ?? cv.entete.disponibilite;
  return {
    entete: { ...cv.entete, ...commun.entete, disponibilite },
    style: commun.style ?? cv.style,
    sections: [
      ...cv.sections.map((section) => partagees.find(({ id }) => id === section.id) ?? section),
      ...partagees.filter(({ id }) => !cv.sections.some((section) => section.id === id)),
    ],
  };
}

function partager({ cle, offres }: Profil, morceau: Commun) {
  const ancien = lireFiche(`commun-${cle}`, RIEN);
  const sections = [...(ancien.sections ?? []).filter(({ id }) => !morceau.sections?.some((section) => section.id === id)), ...(morceau.sections ?? [])];
  const disponibilite = { ...ancien.disponibilite, ...morceau.disponibilite };
  ecrire(`commun-${cle}`, { ...ancien, ...morceau, sections, disponibilite });
  for (const offre of offres) {
    const garde = lireFiche<CvDocument | null>(`cv-${offre.id}`, null);
    if (garde) ecrire(`cv-${offre.id}`, fusionner(garde, morceau, nature(offre)));
  }
}

type Etat = CvDocument | null;

function useHistorique(present: Etat, enregistrer: (etat: Etat) => void) {
  const [passe, setPasse] = useState<Etat[]>([]);
  const [futur, setFutur] = useState<Etat[]>([]);
  const dernier = useRef(0);
  const poser = (etat: Etat) => {
    if (Date.now() - dernier.current > REGROUPEMENT) setPasse([...passe, present].slice(-60));
    dernier.current = Date.now();
    setFutur([]);
    enregistrer(etat);
  };
  const voyager = (source: Etat[], retirer: typeof setPasse, ajouter: typeof setFutur) => () => {
    dernier.current = 0;
    retirer(source.slice(0, -1));
    ajouter((pile) => [...pile, present]);
    enregistrer(source[source.length - 1]);
  };
  return {
    poser,
    annuler: passe.length ? voyager(passe, setPasse, setFutur) : undefined,
    refaire: futur.length ? voyager(futur, setFutur, setPasse) : undefined,
  };
}

export function useCv(profil: Profil, source: Cv, offre: Offre) {
  const contrat = nature(offre);
  const [commun] = useFiche(`commun-${profil.cle}`, RIEN);
  const [garde, garder] = useFiche<Etat>(`cv-${offre.id}`, null);
  const propose = useMemo(() => fusionner(composer(source, offre), commun, nature(offre)), [source, offre, commun]);
  const { poser, annuler, refaire } = useHistorique(garde, garder);
  const cv = garde ?? propose;
  const modifier: Modifier = (recette) => {
    const copie = structuredClone(cv);
    recette(copie);
    poser(copie);
  };
  const reinitialiser = garde ? () => poser(null) : undefined;
  return { cv, contrat, themes: profil.themes, modifier, annuler, refaire, reinitialiser, partager: (morceau: Commun) => partager(profil, morceau) };
}

export type Edition = ReturnType<typeof useCv>;
