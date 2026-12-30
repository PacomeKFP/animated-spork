import { type CvDocument, type Element, FORMES } from "@/lib/cv";
import type { Recette } from "@/lib/edition";
import type { Lettre, Reglages, Role } from "@/lib/lettre";
import { analyser, assembler, MARQUES, type Marque, type Marques } from "@/lib/riche";

export type Cible = { champ: string; role: Role; cote: boolean; debut: number; fin: number };
type Champ = { objet: { reglages?: Reglages }; nom: string; role: Role; cote: boolean; reecrire?: (changer: (texte: string) => string) => void };

const ROLES_ELEMENT = { titre: "intitule", dates: "dates", lieu: "lieu", droite: "dates" } as const;
const NOMS_ENTETE = ["titre", "nom", "disponibilite"] as const;

function champsElement(element: Element, prefixe: string, puces: boolean, cote: boolean): [string, Champ][] {
  const simples = (Object.keys(ROLES_ELEMENT) as (keyof typeof ROLES_ELEMENT)[]).map((nom): [string, Champ] => {
    const reecrire = (changer: (texte: string) => string) => {
      if (element[nom]) element[nom] = changer(element[nom]);
    };
    return [`${prefixe}.${nom}`, { objet: element, nom, role: ROLES_ELEMENT[nom], cote, reecrire }];
  });
  const reecrire = (changer: (texte: string) => string) => {
    element.lignes = element.lignes.map(changer);
  };
  return [...simples, [`${prefixe}.lignes`, { objet: element, nom: "lignes", role: puces ? "puces" : "texte", cote, reecrire }]];
}

/** Tous les textes du CV, avec l'endroit où leurs réglages sont gardés. */
function recenser({ entete, sections }: CvDocument): Map<string, Champ> {
  const tete = NOMS_ENTETE.map((nom): [string, Champ] => [`entete.${nom}`, { objet: entete, nom, role: nom, cote: false }]);
  const lignes = entete.coordonnees.map((_, rang): [string, Champ] => [
    `entete.coordonnees.${rang}`,
    { objet: entete, nom: "coordonnees", role: "coordonnees", cote: false },
  ]);
  const suite = sections.flatMap((section): [string, Champ][] => {
    const cote = section.place === "cote";
    const elements = section.elements.flatMap((element) => champsElement(element, `${section.id}.${element.id}`, FORMES[section.forme].puces, cote));
    return [[`${section.id}.titre`, { objet: section, nom: "titre", role: "rubrique", cote }], ...elements];
  });
  return new Map([...tete, ...lignes, ...suite]);
}

const MARQUES_DE: Partial<Record<keyof Lettre, Marque[]>> = {
  police: [MARQUES.police],
  taille: [MARQUES.taille],
  couleur: [MARQUES.couleur, MARQUES.accent],
  gras: [MARQUES.gras, MARQUES.maigre],
  italique: [MARQUES.italique],
  souligne: [MARQUES.souligne],
};
const marquesDe = (morceau: Lettre) => (Object.keys(morceau) as (keyof Lettre)[]).flatMap((cle) => MARQUES_DE[cle] ?? []);
const sans = (marques: Marques, retirees: Marque[]) => Object.fromEntries(Object.entries(marques).filter(([nom]) => !retirees.includes(nom as Marque)));

const uniformiser = (morceau: Lettre) => (texte: string) =>
  assembler(analyser(texte).map((passage) => ({ ...passage, marques: sans(passage.marques, marquesDe(morceau)) })));

export function lireReglage(cv: CvDocument, champ: string): Lettre {
  const { objet, nom } = recenser(cv).get(champ) ?? {};
  return (nom && objet?.reglages?.[nom]) || {};
}

/** Règle un champ entier : ses passages particuliers prennent la même mise en forme. */
export const regler = (champ: string, morceau: Lettre): Recette =>
  function appliquer(cv) {
    const trouve = recenser(cv).get(champ);
    if (!trouve) return;
    const { objet, nom, reecrire } = trouve;
    const noms = nom === "lignes" && objet.reglages?.nues ? [nom, "nues"] : [nom];
    objet.reglages = { ...objet.reglages, ...Object.fromEntries(noms.map((cle) => [cle, { ...objet.reglages?.[cle], ...morceau }])) };
    reecrire?.(uniformiser(morceau));
  };

/** Règle tous les champs du même genre, dans la page ou dans la colonne. */
export const reglerPartout = ({ role, cote }: Cible, morceau: Lettre): Recette =>
  function appliquer(cv) {
    const cle = cote ? `cote.${role}` : role;
    cv.style.roles = { ...cv.style.roles, [cle]: { ...cv.style.roles?.[cle], ...morceau } };
    for (const { objet, nom, role: autre, cote: place } of recenser(cv).values())
      if (autre === role && place === cote && objet.reglages?.[nom])
        objet.reglages[nom] = Object.fromEntries(Object.entries(objet.reglages[nom]).filter(([reglage]) => !(reglage in morceau)));
  };

/** Même réglage, sur les seuls caractères choisis. */
export const enMarques =
  ({ police, taille, couleur, gras, italique, souligne }: Lettre) =>
  (marques: Marques): Marques => {
    const morceau = { police, taille, couleur, gras, italique, souligne };
    const touchees = marquesDe(Object.fromEntries(Object.entries(morceau).filter(([, valeur]) => valeur !== undefined)));
    return {
      ...sans(marques, touchees),
      ...(police && { p: police }),
      ...(taille && { s: String(taille) }),
      ...(couleur && { k: couleur }),
      ...(gras !== undefined && { [gras ? "b" : "n"]: "" }),
      ...(italique && { i: "" }),
      ...(souligne && { u: "" }),
    };
  };

export const surPassage = (morceau: Lettre) => Object.keys(morceau).every((cle) => cle in MARQUES_DE);

/** Rend au champ la mise en forme du thème. */
export const effacer = (champ: string): Recette =>
  function appliquer(cv) {
    const trouve = recenser(cv).get(champ);
    if (!trouve) return;
    trouve.objet.reglages = Object.fromEntries(Object.entries(trouve.objet.reglages ?? {}).filter(([nom]) => nom !== trouve.nom));
    trouve.reecrire?.((texte) => assembler(analyser(texte).map(({ texte: nu }) => ({ texte: nu, marques: {} }))));
  };

/** Les mesures relevées sur un CV importé n'ont plus de sens dans un autre thème. */
export function oublierMesures({ entete, sections }: CvDocument) {
  for (const objet of [entete, ...sections, ...sections.flatMap(({ elements }) => elements)]) objet.reglages = undefined;
}
