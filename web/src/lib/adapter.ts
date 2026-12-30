import { type CvDocument, type Element, type Entete, NUE, type Section } from "@/lib/cv";
import { estStage, type Offre } from "@/lib/donnees";

type Vise = Pick<Offre, "contrat"> & Partial<Pick<Offre, "titre_cv" | "profil" | "redige" | "ordre">>;

const estNue = (ligne: string) => ligne.startsWith(NUE);

/** Un ordre calculé pour une autre version de la liste est ignoré. */
function ranger<T>(liste: T[], ordre: number[] = []) {
  const complet = ordre.length === liste.length && new Set(ordre).size === liste.length && ordre.every((rang) => rang < liste.length);
  return complet ? ordre.map((rang) => liste[rang]) : [...liste];
}

/** Les lignes à puce changent d'ordre, les autres gardent leur place. */
function rangerLignes(lignes: string[], ordre?: number[]) {
  const puces = ranger(
    lignes.filter((ligne) => !estNue(ligne)),
    ordre,
  );
  return lignes.map((ligne) => (estNue(ligne) ? ligne : (puces.shift() as string)));
}

const choisirDisponibilite = ({ disponibilite, disponibilites }: Entete, offre: Vise) =>
  disponibilites && Object.values(disponibilites).includes(disponibilite) ? disponibilites[estStage(offre) ? "stage" : "emploi"] : disponibilite;

/** CV d'une offre : le CV de base avec son intitulé, son profil et l'ordre de ses lignes. Même règle que `serveur/documents.py`. */
export function adapter(cv: CvDocument, offre: Vise): CvDocument {
  const { titre_cv, profil, redige, ordre = {} } = offre;
  const ecrit = redige || !cv.propre;
  const ordonner = (section: Section) => (element: Element) => ({ ...element, lignes: rangerLignes(element.lignes, ordre[`${section.id}.${element.id}`]) });
  const reprendre = (section: Section): Section => {
    const [premier, ...suite] = section.elements;
    if (section.id === "profil" && ecrit && profil && premier) return { ...section, elements: [{ ...premier, lignes: [profil] }, ...suite] };
    return { ...section, elements: ranger(section.elements, ordre[section.id]).map(ordonner(section)) };
  };
  const entete = { ...cv.entete, titre: (ecrit && titre_cv) || cv.entete.titre, disponibilite: choisirDisponibilite(cv.entete, offre) };
  return { ...cv, entete, sections: cv.sections.map(reprendre) };
}
