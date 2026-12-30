import type { Paragraphe } from "@/import/etapes";
import { contenu, type Ligne, type Morceau } from "@/import/lignes";
import { estContact, estDate } from "@/import/motifs";
import { signature } from "@/import/rubriques";

export type Coordonnees = { rangees: Ligne[][]; separateur: "barre" | "point" | "espace"; icones: boolean };
export type EnTete = { nom?: Paragraphe; titre?: Paragraphe; complements: Paragraphe[]; coordonnees: Coordonnees };

const SEPARATEURS = /\s+([|•·∙◦–/])\s+/g;
const METIER =
  /stage|alternan|recherche|ing[ée]nieur|consultant|[ée]tudiant|d[ée]velopp|data|charg[ée]|chef|assistant|analyst|manager|designer|engineer|student|responsable|cv\b|curriculum/i;

const memeRangee = (une: Ligne, autre: Ligne) => Math.abs(une.y - autre.y) < 0.4 * Math.min(une.taille, autre.taille);

function grouper(lignes: Ligne[]) {
  const rangees: Ligne[][] = [];
  for (const ligne of lignes) {
    const voisine = rangees.at(-1)?.[0];
    if (voisine && memeRangee(voisine, ligne)) rangees.at(-1)?.push(ligne);
    else rangees.push([ligne]);
  }
  return rangees.map((rangee) => rangee.sort((a, b) => a.x - b.x));
}

const adresses = (lignes: Ligne[]) =>
  lignes
    .map(contenu)
    .filter((texte) => /@|linkedin/i.test(texte))
    .join(" ")
    .toLowerCase();

/** Une ligne ressemble d'autant plus au nom qu'elle est grande et que l'adresse mail en reprend les mots. */
function noterNom(ligne: Ligne, mails: string) {
  const texte = contenu(ligne);
  const mots = texte.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
  const repris = mots.filter((mot) => mails.includes(mot.normalize("NFD").replace(/\p{M}/gu, ""))).length;
  if (/\d|[|:@]/.test(texte) || mots.length > 6 || !mots.length) return 0;
  return ligne.taille * (1 + repris) * (METIER.test(texte) ? 0.4 : 1);
}

/** Lignes voisines écrites dans le même style, comme un titre sur deux lignes. */
function etendre(ligne: Ligne, lignes: Ligne[]) {
  const suite: Ligne[] = [ligne];
  for (const voisine of lignes.filter(({ y }) => y > ligne.y)) {
    const dernier = suite.at(-1) as Ligne;
    if (signature(voisine) === signature(ligne) && voisine.y - dernier.y < 1.6 * ligne.taille) suite.push(voisine);
  }
  return suite;
}

/** Morceaux d'un texte entre ses séparateurs, avec leur place d'après le nombre de lettres. */
function separer(morceau: Morceau): Morceau[] {
  const pas = (morceau.fin - morceau.x) / morceau.texte.length;
  const bornes = [...morceau.texte.matchAll(SEPARATEURS)].flatMap(({ index, 0: signe }) => [index, index + signe.length]);
  const coupes = [0, ...bornes, morceau.texte.length];
  return coupes.flatMap((debut, rang) =>
    rang % 2
      ? []
      : [{ ...morceau, texte: morceau.texte.slice(debut, coupes[rang + 1]).trimEnd(), x: morceau.x + debut * pas, fin: morceau.x + coupes[rang + 1] * pas }],
  );
}

const estSeparateur = ({ texte }: Morceau) => /^[|•·∙]$/.test(texte.trim());

/** Coupe une ligne de coordonnées à chaque séparateur et devant chaque icône. */
function decouper(ligne: Ligne): Ligne[] {
  const parts: Morceau[][] = [[]];
  const ouvrir = () => parts.push([]);
  const ranger = (part: Morceau, rang: number) => {
    if (rang) ouvrir();
    if (part.texte.trim()) parts.at(-1)?.push(part);
  };
  for (const morceau of ligne.morceaux) {
    if (morceau.icones || estSeparateur(morceau)) ouvrir();
    if (!estSeparateur(morceau)) (morceau.icones ? [morceau] : separer(morceau)).forEach(ranger);
  }
  const ecrites = parts.filter((part) => part.some(({ icones }) => !icones));
  return ecrites.map((morceaux) => ({ ...ligne, morceaux, x: morceaux[0].x, fin: (morceaux.at(-1) as Morceau).fin }));
}

function lireCoordonnees(rangees: Ligne[][]): Coordonnees {
  const signe = rangees
    .flat()
    .map((ligne) => [...contenu(ligne).matchAll(SEPARATEURS)][0]?.[1])
    .find(Boolean);
  const separateur = !signe ? "espace" : signe === "|" || signe === "/" || signe === "–" ? "barre" : "point";
  return {
    rangees: rangees.map((rangee) => rangee.flatMap(decouper)),
    separateur,
    icones: rangees.flat(2).some(({ icone, morceaux }) => icone || morceaux.some(({ icones }) => icones)),
  };
}

const estCoordonnee = (ligne: Ligne) => ligne.morceaux.some(({ icones }) => icones) || (estContact(contenu(ligne)) && !estDate(contenu(ligne)));

/** Coordonnées, avec les lignes de même style rangées dans le même bloc, comme une adresse postale. */
function chercherContacts(lignes: Ligne[]) {
  const sures = lignes.filter(estCoordonnee);
  const voisine = (ligne: Ligne, sure: Ligne) => {
    const alignees = Math.abs(ligne.x - sure.x) < 2 || Math.abs(ligne.fin - sure.fin) < 2;
    const proches = memeRangee(ligne, sure) || (alignees && Math.abs(ligne.y - sure.y) < 4 * sure.taille);
    return proches && signature(ligne) === signature(sure);
  };
  return lignes.filter((ligne) => sures.includes(ligne) || (!METIER.test(contenu(ligne)) && sures.some((sure) => voisine(ligne, sure))));
}

/** Reconnaît le nom, le métier visé et les coordonnées parmi les lignes du haut. */
export function lireEnTete(lignes: Ligne[], page: Ligne[]): EnTete {
  const rangees = grouper(lignes.toSorted((a, b) => a.y - b.y));
  const contacts = chercherContacts(rangees.flat());
  const autres = lignes.filter((ligne) => !contacts.includes(ligne));
  const mails = adresses(page);
  const [elu] = autres.map((ligne) => ({ ligne, note: noterNom(ligne, mails) })).sort((a, b) => b.note - a.note);
  const nom = elu?.note ? etendre(elu.ligne, autres) : undefined;
  const reste = autres.filter((ligne) => !nom?.includes(ligne));
  const grande = reste.toSorted((a, b) => b.taille - a.taille)[0];
  const titre = grande && etendre(grande, reste);
  const complements = grouper(reste.filter((ligne) => !titre?.includes(ligne)));
  return { nom, titre, complements, coordonnees: lireCoordonnees(grouper(contacts)) };
}
