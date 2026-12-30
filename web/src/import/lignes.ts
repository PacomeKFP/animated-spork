import type { Filet } from "@/import/formes";
import type { Plage } from "@/import/matrices";
import type { Signe } from "@/import/plume";
import type { Fonte } from "@/import/polices";

export type Morceau = Fonte & { texte: string; x: number; fin: number; taille: number; couleur: string; exposant?: boolean };
/** Puce : milieu du signe, en points sur la page ; « exacte » quand elle est dessinée et non écrite. */
export type Pastille = { signe: string; x: number; y: number; taille: number; couleur: string; exacte?: boolean };
export type Icone = Plage & { couleur: string };
/** Une ligne écrite : « y » est la hauteur sur laquelle posent les lettres, « serre » l'écart ajouté entre elles. */
export type Ligne = { x: number; fin: number; y: number; taille: number; serre: number; morceaux: Morceau[]; puce?: Pastille; filet?: Filet; icone?: Icone };
type Lettre = Omit<Signe, "police"> & Fonte & { espace?: boolean; exposant?: boolean };

/** Blanc qui sépare deux textes, en fraction de la taille : plus court quand le style change. */
const COUPURE = { meme: 1.5, autre: 0.7, aligne: 0.8 };
const ESPACE = { sans: 0.16, avec: 0.3 };
const SIGNES: [RegExp, string][] = [
  [/[❖\uf076]/u, "losanges"],
  [/[◆◇♦⬥]/u, "losange"],
  [/[➢➤►▶▸‣→➔➜\uf0d8\uf0e0]/u, "fleche"],
  [/[✓✔☑\uf0fc]/u, "coche"],
  [/[■□▪▫◼\uf0a7]/u, "carre"],
  [/[○◦\uf06f]/u, "cercle"],
  [/[•●·∙⚫\uf0b7]/u, "rond"],
  [/^[-–—−‐]$/u, "tiret"],
];
const LOIN = 45;
/** Signes qui séparent deux textes d'une même ligne, gardés à part pour connaître leur place. */
const SEPARE = /^[|•·∙]$/;

export const contenu = ({ morceaux }: Ligne) => morceaux.map(({ texte }) => texte).join("");
export const mediane = (valeurs: number[]) => valeurs.toSorted((a, b) => a - b)[Math.floor(valeurs.length / 2)] ?? 0;
const finDe = ({ x, l }: Lettre) => x + l;
const vide = ({ texte }: { texte: string }) => !texte.trim();
const LIGATURES = /[\ufb00-\ufb06]/g;

type Allure = Pick<Morceau, "police" | "gras" | "demi" | "italique" | "icones" | "taille" | "couleur" | "exposant">;
export const memeStyle = (une: Allure, autre: Allure) =>
  une.police === autre.police &&
  une.gras === autre.gras &&
  une.demi === autre.demi &&
  une.italique === autre.italique &&
  une.icones === autre.icones &&
  une.couleur === autre.couleur &&
  une.exposant === autre.exposant &&
  Math.abs(une.taille - autre.taille) < 0.06;

/** Lettres posées sur la même ligne d'écriture, de gauche à droite. */
function aligner(signes: Lettre[]) {
  const rangees: Lettre[][] = [];
  for (const signe of signes.toSorted((a, b) => a.y - b.y)) {
    const premiere = rangees.at(-1)?.[0];
    if (premiere && signe.y - premiere.y < 0.25 * Math.min(signe.taille, premiere.taille)) rangees.at(-1)?.push(signe);
    else rangees.push([signe]);
  }
  return rangees.map((rangee) => rangee.sort((a, b) => a.x - b.x));
}

function couper(rangee: Lettre[]) {
  const segments: Lettre[][] = [];
  let [fin, espace] = [Number.NEGATIVE_INFINITY, false];
  for (const lettre of rangee) {
    if (vide(lettre)) {
      espace = true;
      continue;
    }
    const precedente = segments.at(-1)?.at(-1);
    const seuil = precedente && !memeStyle(precedente, lettre) ? COUPURE.autre : COUPURE.meme;
    if (lettre.x - fin > seuil * lettre.taille) segments.push([]);
    segments.at(-1)?.push({ ...lettre, espace });
    [fin, espace] = [Math.max(fin, finDe(lettre)), false];
  }
  return segments;
}

/** Un blanc moyen sépare deux textes quand ce qui le suit est aligné avec d'autres débuts de ligne. */
function fendre(rangees: Lettre[][][]) {
  const large = (lettre: Lettre, avant?: Lettre) => !!avant && lettre.x - finDe(avant) > COUPURE.aligne * lettre.taille;
  const places = rangees.flat().flatMap((segment) => segment.filter((lettre, rang) => !rang || large(lettre, segment[rang - 1])).map(({ x }) => x));
  const alignee = ({ x }: Lettre) => places.filter((place) => Math.abs(place - x) < 0.7).length > 2;
  const couperIci = (lettre: Lettre, avant?: Lettre) => large(lettre, avant) && alignee(lettre);
  return rangees.map((segments) =>
    segments.flatMap((segment) => {
      const coupes = segment.flatMap((lettre, rang) => (couperIci(lettre, segment[rang - 1]) ? [rang] : []));
      return [0, ...coupes].map((debut, rang) => segment.slice(debut, coupes[rang]));
    }),
  );
}

/** Rattache le « e » de « 2e » à la ligne qui le porte. */
function rattacher(rangees: Lettre[][][]) {
  rangees.forEach((segments, rang) => {
    rangees[rang] = segments.filter((segment) => {
      const [{ x, y, taille }] = segment;
      const porte = (hote: Lettre) => taille < 0.85 * hote.taille && hote.y - y > 0.15 * hote.taille && hote.y - y < 0.65 * hote.taille;
      const voisin = rangees.slice(rang + 1, rang + 3).flat();
      const cible = voisin.find((lettres) => lettres.some((hote) => porte(hote) && Math.abs(x - finDe(hote)) < 0.35 * hote.taille));
      cible?.push(...segment.map((lettre) => ({ ...lettre, exposant: true })));
      cible?.sort((a, b) => a.x - b.x);
      return !cible;
    });
  });
}

function ecrire(lettres: Lettre[], seuil: number): Ligne {
  const ecarts = lettres.slice(1).map((lettre, rang) => (lettre.x - finDe(lettres[rang])) / lettre.taille);
  const serre = mediane(ecarts.filter((ecart) => ecart < 0.5));
  const morceaux: Morceau[] = [];
  lettres.forEach((lettre, rang) => {
    const { texte, l: _l, y: _y, espace, ...style } = lettre;
    const dernier = morceaux.at(-1);
    const blanc = dernier && (espace || ecarts[rang - 1] > serre + seuil) ? " " : "";
    if (dernier && memeStyle(dernier, lettre) && !SEPARE.test(texte) && !SEPARE.test(dernier.texte.trim()))
      Object.assign(dernier, { texte: dernier.texte + blanc + texte, fin: finDe(lettre) });
    else morceaux.push({ ...style, texte: blanc + texte, fin: finDe(lettre) });
  });
  const base = lettres.filter(({ exposant }) => !exposant);
  const fin = Math.max(...lettres.map(finDe));
  return { x: lettres[0].x, fin, y: mediane(base.map(({ y }) => y)), taille: mediane(base.map(({ taille }) => taille)), serre, morceaux };
}

const signeDe = (texte: string) => SIGNES.find(([motif]) => motif.test(texte))?.[1];

function detacher(segment: Lettre[], suivant?: Lettre[]): [Lettre, Lettre[]] | null {
  const [tete, ...reste] = segment;
  if (!signeDe(tete.texte)) return null;
  if (!reste.length) return suivant && suivant[0].x - finDe(tete) < LOIN ? [tete, suivant] : null;
  return reste[0].espace || reste[0].x - finDe(tete) > 0.3 * tete.taille ? [tete, reste] : null;
}

function epingler({ texte, x, y, l, taille, couleur }: Lettre): Pastille {
  const signe = signeDe(texte) as string;
  return { signe, x: x + l / 2, y: y - taille * 0.33, taille: signe === "rond" ? l * 0.62 : l * 0.8, couleur };
}

/** Lignes de texte de la page, coupées là où un grand blanc sépare deux textes. */
export function releverLignes(traces: Signe[], fontes: Map<string, Fonte>): Ligne[] {
  const signes = traces.map((signe) => ({
    ...signe,
    ...(fontes.get(signe.police) as Fonte),
    texte: signe.texte.replace(LIGATURES, (ligature) => ligature.normalize("NFKD")),
  }));
  const seuil = signes.filter(vide).length > signes.length * 0.05 ? ESPACE.avec : ESPACE.sans;
  const rangees = fendre(aligner(signes).map(couper));
  rattacher(rangees);
  return rangees.flatMap((segments) => {
    const lignes: Ligne[] = [];
    for (let rang = 0; rang < segments.length; rang++) {
      const [puce, texte] = detacher(segments[rang], segments[rang + 1]) ?? [null, segments[rang]];
      if (texte === segments[rang + 1]) rang++;
      lignes.push({ ...ecrire(texte, seuil), puce: puce ? epingler(puce) : undefined });
    }
    return lignes;
  });
}
