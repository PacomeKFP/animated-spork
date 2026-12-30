import type { Carnet, Cible } from "@/import/document";
import { type Bloc, empilerSection, type Noeud } from "@/import/flux";
import { alleger, bordsDe, cleDe, lireLettre, partager } from "@/import/habiller";
import { mediane } from "@/import/lignes";
import type { CvDocument, Section } from "@/lib/cv";
import type { Lettre, Reglages } from "@/lib/lettre";

export type Suivi = { cible: Cible; lettre: Lettre };

const INTERLIGNE = 1.2;
const estEnTete = ({ champ }: Cible) => champ.startsWith("entete.");
const premiere = ({ paragraphes }: Cible) => Math.min(...paragraphes.map(([{ y }]) => y));

/** Un texte d'une seule ligne prend l'interligne des autres textes de sa colonne. */
function completer(suivis: Suivi[]) {
  for (const cote of [true, false]) {
    const siens = suivis.filter(({ cible }) => cible.cote === cote);
    const courant = mediane(siens.flatMap(({ cible, lettre }) => (cible.role === "texte" || cible.role === "puces" ? (lettre.interligne ?? []) : [])));
    for (const { lettre } of siens) lettre.interligne ??= courant || INTERLIGNE;
  }
}

/** Un intitulé court peut tomber au milieu par hasard : il n'est centré que si ses semblables le sont. */
function decentrer(suivis: Suivi[]) {
  const groupes = Map.groupBy(
    suivis.filter(({ cible }) => !estEnTete(cible)),
    ({ cible }) => cleDe(cible),
  );
  for (const membres of groupes.values()) {
    const centres = membres.filter(({ lettre }) => lettre.aligne === "centre");
    if (centres.length < 0.6 * membres.length) for (const { lettre } of centres) lettre.aligne = "gauche";
  }
}

export function suivre(carnet: Carnet): Suivi[] {
  const suivis: Suivi[] = carnet.cibles.map((cible) => ({ cible, lettre: lireLettre(cible, bordsDe(carnet, cible)) }));
  completer(suivis);
  decentrer(suivis);
  return suivis;
}

/** La place d'une liste vient de ses puces ; sans aucune puce, un repère vide la porte. */
function fondre(suivis: Suivi[], siens: Suivi[]): Bloc[] {
  const [nues, autres] = [siens.find(({ cible }) => cible.champ.endsWith(".nues")), siens.filter(({ cible }) => !cible.champ.endsWith(".nues"))];
  const blocs = autres.map((suivi) => ({ suivi, sources: [suivi.cible.champ], y: premiere(suivi.cible) }));
  if (!nues) return blocs;
  const [champ, y] = [nues.cible.champ.replace(/nues$/, "lignes"), premiere(nues.cible)];
  const jumeau = blocs.find(({ suivi }) => suivi.cible.champ === champ);
  if (jumeau) Object.assign(jumeau, { sources: [champ, nues.cible.champ], y: Math.min(jumeau.y, y) });
  if (jumeau) return blocs;
  const repere: Suivi = { cible: { champ, role: "puces", cote: nues.cible.cote, base: {}, paragraphes: [] }, lettre: {} };
  suivis.push(repere);
  return [...blocs, { suivi: repere, sources: [nues.cible.champ], y }];
}

/** Ordre dans lequel les blocs s'empilent, en-tête et colonnes compris. */
export function enchainer({ releve: { lieuEntete, zones } }: Carnet, { sections }: CvDocument, suivis: Suivi[]): Noeud[] {
  const blocs = (champ: string) =>
    fondre(
      suivis,
      suivis.filter(({ cible }) => cible.champ.startsWith(champ) && cible.role !== "dates"),
    );
  const entete = blocs("entete.").sort((a, b) => a.y - b.y);
  const pile = (place: Section["place"]) => sections.filter((section) => section.place === place).flatMap((section) => empilerSection(section, blocs));
  const [corps, cote, suite] = [pile("corps"), pile("cote"), pile("large")];
  if (lieuEntete === "tete" || !zones.colonne) return [...entete, { piles: [corps, cote] }, ...suite];
  return [{ piles: lieuEntete === "cote" ? [corps, [...entete, ...cote]] : [[...entete, ...corps], cote] }, ...suite];
}

function rangerReglage(cv: CvDocument, champ: string, lettre: Lettre) {
  const [tete, ...suite] = champ.split(".");
  const section = cv.sections.find(({ id }) => id === tete);
  const interne: { reglages?: Reglages } | undefined = suite.length > 1 ? section?.elements.find(({ id }) => id === suite[0]) : section;
  const porteur = tete === "entete" ? cv.entete : interne;
  if (porteur && Object.keys(lettre).length) porteur.reglages = { ...porteur.reglages, [suite.at(-1) as string]: lettre };
}

const sansReglages = <T extends { reglages?: Reglages }>(objet: T): T => ({ ...objet, reglages: undefined });

/** Écrit la mise en forme dans le document : d'abord ce qui est commun à un rôle, puis les écarts de chaque texte. */
export function appliquer(cv: CvDocument, suivis: Suivi[]): CvDocument {
  const sections = cv.sections.map((section) => ({ ...sansReglages(section), elements: section.elements.map(sansReglages) }));
  const copie: CvDocument = { entete: sansReglages(cv.entete), sections, style: cv.style };
  const roles: Record<string, Lettre> = {};
  for (const [cle, groupe] of Map.groupBy(suivis, ({ cible }) => cleDe(cible))) {
    const { commun, ecarts } = partager(groupe.map(({ lettre }) => lettre));
    roles[cle] = commun;
    for (const [rang, { cible }] of groupe.entries()) rangerReglage(copie, cible.champ, ecarts[rang]);
  }
  return { ...copie, style: { ...cv.style, roles: alleger(roles) } };
}
