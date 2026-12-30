import type { CvDocument, Element, Section } from "@/lib/cv";
import { brut } from "@/lib/riche";

const NIVEAU = /\b[abc][12]\b|matern|courant|bilingue|natif|native|fluent|toeic|toefl|ielts|avanc|interm|scolaire|professionnel|notions/i;

const lignesDe = (section?: Section) => (section?.elements.flatMap(({ lignes }) => lignes) ?? []).map(brut).filter(Boolean);
const texteDe = ({ titre, lieu, dates, lignes }: Element) => brut([titre, lieu, dates, ...lignes].join(" "));

/** Points à compléter, lus dans le CV affiché : un point disparaît dès que l'information est écrite, où qu'elle soit. */
export function controler({ entete, sections, propre }: CvDocument): string[] {
  const visibles = sections.filter(({ visible }) => visible);
  const trouver = (cle: string) => visibles.find(({ id }) => id === cle);
  const tout = [brut(entete.coordonnees.join(" ")), ...visibles.flatMap(({ elements }) => elements.map(texteDe))].join(" ");
  const etapes = trouver("experiences")?.elements ?? [];
  const langues = lignesDe(trouver("langues"));
  const sansChiffre = etapes.filter(({ lignes }) => lignes.length && !/\d/.test(lignes.join(" ")));
  const points: [boolean, string][] = [
    [!/@/.test(tout), "Ajoute ton adresse e-mail"],
    [!/\d{2}[\s.]?\d{2}[\s.]?\d{2}/.test(tout), "Ajoute ton numéro de téléphone"],
    [!propre && !entete.disponibilite, "Indique ta disponibilité, en haut à droite"],
    [!lignesDe(trouver("profil")).length, "Écris deux ou trois phrases de profil"],
    [!langues.length, "Ajoute tes langues avec leur niveau"],
    ...langues.filter((langue) => !NIVEAU.test(langue)).map((langue): [boolean, string] => [true, `Précise le niveau : ${langue}`]),
    ...etapes.filter((etape) => !/(19|20)\d{2}/.test(texteDe(etape))).map(({ titre }): [boolean, string] => [true, `Ajoute les dates : ${brut(titre)}`]),
    [sansChiffre.length > 0, `Ajoute un chiffre ou un résultat : ${brut(sansChiffre[0]?.titre ?? "")}`],
  ];
  return points.filter(([manque]) => manque).map(([, conseil]) => conseil);
}
