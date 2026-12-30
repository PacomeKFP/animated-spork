import type { Carnet, Cible } from "@/import/document";
import { contenu, type Ligne, mediane } from "@/import/lignes";
import { enCapitales } from "@/import/motifs";
import type { Bords } from "@/import/rassembler";
import { principal } from "@/import/rubriques";
import type { Alignement, Lettre } from "@/lib/lettre";

const arrondir = (valeur: number, pas = 100) => Math.round(valeur * pas) / pas;
const proche = (un: number, autre: number, ecart = 2.5) => Math.abs(un - autre) < ecart;

/** Les lignes pleines touchent les deux bords dans un texte justifié. */
function aligner(cible: Cible, { gauche, droite }: Bords): Alignement {
  const lignes = cible.paragraphes.flat();
  const suivies = cible.paragraphes.flatMap((paragraphe) => paragraphe.slice(0, -1));
  if (suivies.length && suivies.filter(({ fin }) => proche(fin, droite, 2)).length > 0.7 * suivies.length) return "justifie";
  const centrees = lignes.filter(({ x, fin }) => proche((x + fin) / 2, (gauche + droite) / 2, 4) && x > gauche + 4);
  if (centrees.length === lignes.length && cible.role !== "coordonnees") return "centre";
  return lignes.every(({ x, fin }) => proche(fin, droite) && x > (gauche + droite) / 2) ? "droite" : "gauche";
}

function centrer(cible: Cible, { gauche, droite }: Bords): Alignement {
  const rangees = [...Map.groupBy(cible.paragraphes.flat(), ({ y }) => Math.round(y))].map(([, lignes]) => lignes);
  const milieux = rangees.map((lignes) => (Math.min(...lignes.map(({ x }) => x)) + Math.max(...lignes.map(({ fin }) => fin))) / 2);
  if (milieux.every((milieu) => proche(milieu, (gauche + droite) / 2, 6)) && rangees.some((lignes) => lignes[0].x > gauche + 6)) return "centre";
  const fins = rangees.map((lignes) => Math.max(...lignes.map(({ fin }) => fin)));
  return rangees.length > 1 && fins.every((fin) => proche(fin, fins[0], 1)) && rangees.some(([{ x }]) => !proche(x, rangees[0][0].x)) ? "droite" : "gauche";
}

/** Hauteur de ligne, d'après l'écart entre deux lignes d'un même paragraphe. */
function espacer({ paragraphes, base }: Cible) {
  const pas = paragraphes.flatMap((paragraphe) => paragraphe.slice(1).map(({ y }, rang) => y - paragraphe[rang].y));
  return pas.length ? arrondir(mediane(pas) / (base.taille as number), 1000) : undefined;
}

const puceDe = (lignes: Ligne[]) => {
  const puce = lignes.find((ligne) => ligne.puce)?.puce;
  return puce && { signe: puce.signe, taille: arrondir(puce.taille), couleur: puce.couleur };
};

/** Hauteur de ligne d'un titre souligné : assez basse pour que le trait puisse passer tout près. */
const SERRE = 0.9;

/** Mise en forme d'un texte, lue sur ses lignes d'origine. */
export function lireLettre(cible: Cible, bords: Bords): Lettre {
  const lignes = cible.paragraphes.flat();
  const aligne = cible.role === "coordonnees" ? centrer(cible, bords) : aligner(cible, bords);
  const lettre: Lettre = { ...cible.base, aligne, interligne: espacer(cible) };
  const serre = mediane(lignes.map(({ serre, morceaux }) => serre + principal({ morceaux }).ecart));
  if (Math.abs(serre) > 0.004) lettre.approche = arrondir(serre, 1000);
  if (cible.role === "rubrique") lettre.capitales = enCapitales(contenu(lignes[0]));
  const { filet } = lignes.at(-1) as Ligne;
  if (filet) Object.assign(lettre, { filet: filet.couleur, epais: arrondir(filet.epais), ecart: 0, interligne: Math.min(lettre.interligne ?? SERRE, SERRE) });
  const puce = puceDe(lignes);
  return puce ? { ...lettre, puce } : lettre;
}

const compter = (valeurs: unknown[]) => [...Map.groupBy(valeurs, (valeur) => JSON.stringify(valeur) ?? "")].sort((a, b) => b[1].length - a[1].length)[0][1][0];
const pareil = (une: unknown, autre: unknown) => JSON.stringify(une) === JSON.stringify(autre);

/** Valeurs qui ne changent rien, pour qu'un texte sans filet n'hérite pas de celui des autres. */
const NEUTRE: Lettre = { puce: { signe: "aucune" }, filet: "", approche: 0, capitales: false, avant: 0, entre: 0, retrait: 0, dx: 0, dy: 0, aligne: "gauche" };

/** Réglages communs à tous les textes d'un même rôle ; les autres ne gardent que leurs écarts. */
export function partager(membres: Lettre[]) {
  const complets = membres.map((lettre) => ({ ...NEUTRE, ...lettre }));
  const cles = [...new Set(complets.flatMap((lettre) => Object.keys(lettre)))] as (keyof Lettre)[];
  const choisir = (lettre: Lettre, garder: (cle: keyof Lettre) => boolean) =>
    Object.fromEntries(cles.filter((cle) => lettre[cle] !== undefined && garder(cle)).map((cle) => [cle, lettre[cle]])) as Lettre;
  const commun = Object.fromEntries(cles.map((cle) => [cle, compter(complets.map((lettre) => lettre[cle]))])) as Lettre;
  return { commun: choisir(commun, () => true), ecarts: complets.map((lettre) => choisir(lettre, (cle) => !pareil(lettre[cle], commun[cle]))) };
}

/** Retire les valeurs neutres, sauf dans la colonne où elles effacent celles de la partie principale. */
export function alleger(roles: Record<string, Lettre>) {
  const utile = (role: string, cle: keyof Lettre, valeur: unknown) =>
    !pareil(valeur, NEUTRE[cle]) || (role.startsWith("cote.") && !pareil(roles[role.slice(5)]?.[cle] ?? NEUTRE[cle], valeur));
  return Object.fromEntries(
    Object.entries(roles).map(([role, lettre]) => [
      role,
      Object.fromEntries(Object.entries(lettre).filter(([cle, valeur]) => utile(role, cle as keyof Lettre, valeur))) as Lettre,
    ]),
  );
}

const UNIQUES = new Set(["nom", "titre", "disponibilite", "coordonnees"]);
/** Les rôles de la colonne ont leur propre style, sauf ceux de l'en-tête, qui n'existent qu'une fois. */
export const cleDe = ({ role, cote }: Pick<Cible, "role" | "cote">) => (cote && !UNIQUES.has(role) ? `cote.${role}` : role);

export function bordsDe({ releve: { bords, lieuEntete } }: Carnet, { champ, cote }: Cible): Bords {
  return bords[champ.startsWith("entete.") && lieuEntete === "tete" ? "tete" : cote ? "cote" : "corps"];
}
