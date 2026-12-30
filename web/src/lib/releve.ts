import type { Graisse, Police } from "@/lib/polices";
import { textesDe } from "@/lib/selection";

export type Couleur = [number, number, number, number];
export type Mot = {
  texte: string;
  x: number;
  y: number;
  l: number;
  haut: number;
  bas: number;
  taille: number;
  police: Police;
  graisse: Graisse;
  epaissi: boolean;
  approche: number;
  couleur: Couleur;
};
type Cadre = { x: number; y: number; l: number; h: number };
/** « fond » : aplat d'une grande zone, peint avant les dessins. */
export type Boite = Cadre & { fond?: boolean; couleur: Couleur; rayon?: number; trait?: number; sommets?: number[][] };
export type Image = Cadre & { source: string; rayon: number };
export type Dessin = { x: number; y: number; echelle: number; trace: string; couleur?: Couleur; bord?: Couleur; epais?: number };
export type Lien = Cadre & { adresse: string };

const pinceau = document.createElement("canvas").getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
const connues = new Map<string, Couleur>();

function decoder(couleur: string): Couleur {
  const connue = connues.get(couleur);
  if (connue) return connue;
  pinceau.clearRect(0, 0, 1, 1);
  pinceau.fillStyle = couleur;
  pinceau.fillRect(0, 0, 1, 1);
  const [r, v, b, a] = pinceau.getImageData(0, 0, 1, 1).data;
  connues.set(couleur, [r / 255, v / 255, b / 255, a / 255]);
  return [r / 255, v / 255, b / 255, a / 255];
}

function lireLettres({ fontFamily, fontWeight, fontStyle, fontSize, letterSpacing, color }: CSSStyleDeclaration) {
  const penche = fontStyle === "italic";
  const graisse: Graisse = penche ? "italique" : Number(fontWeight) >= 700 ? "700" : fontWeight === "600" ? "600" : "400";
  const police = /CV ([\w-]+)/.exec(fontFamily)?.[1] as Police;
  const mesures = { taille: Number.parseFloat(fontSize), approche: Number.parseFloat(letterSpacing) || 0 };
  return { police, graisse, epaissi: penche && Number(fontWeight) >= 600, ...mesures, couleur: decoder(color) };
}

const CESURE = "\u00ad";
/** Une césure devient un vrai tiret en fin de ligne et disparaît ailleurs. */
const cesurer = (texte: string, coupe: boolean) => texte.replace(/\u00ad$/, coupe ? "-" : "").replaceAll(CESURE, "");

/** Cadres d'un passage, sans le tiret de césure que le navigateur compte aussi avec la lettre qui le suit. */
function cadrer(noeud: Text, debut: number, fin: number) {
  const zone = document.createRange();
  const lire = (de: number, a: number) => {
    zone.setStart(noeud, de);
    zone.setEnd(noeud, a);
    return [...zone.getClientRects()].filter(({ width }) => width > 0);
  };
  const tirets = noeud.data[debut - 1] === CESURE ? lire(debut - 1, debut).length : 0;
  return lire(debut, fin).slice(tirets);
}

function* morceaux(noeud: Text) {
  for (const { index, 0: mot } of noeud.data.matchAll(/\S+/g)) {
    const bout = index + mot.length;
    for (let debut = index, fin = bout; debut < bout; debut = fin, fin = bout) {
      let cadres = cadrer(noeud, debut, fin);
      while (fin > debut + 1 && cadres.length > 1) cadres = cadrer(noeud, debut, --fin);
      if (cadres[0]) yield { texte: cesurer(noeud.data.slice(debut, fin), fin < bout), cadre: cadres[0] };
    }
  }
}

/** Textes de la page, l'en-tête d'abord même quand il est dans une colonne. */
function textesOrdonnes(feuille: HTMLElement) {
  const entete = feuille.querySelector("header");
  const textes = textesDe(feuille);
  return [...textes.filter((texte) => entete?.contains(texte)), ...textes.filter((texte) => !entete?.contains(texte))];
}

export const releverMots = (feuille: HTMLElement) => mesurerMots(textesOrdonnes(feuille), feuille.getBoundingClientRect());

/** Place, style et texte de chaque mot affiché. */
export function mesurerMots(textes: Text[], origine: DOMRect): Mot[] {
  const mots: Mot[] = [];
  for (const noeud of textes) {
    const style = getComputedStyle(noeud.parentElement as Element);
    const lettres = lireLettres(style);
    const casse = (texte: string) => (style.textTransform === "uppercase" ? texte.toLocaleUpperCase("fr") : texte);
    pinceau.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const { fontBoundingBoxAscent } = pinceau.measureText("x");
    for (const { texte, cadre } of morceaux(noeud)) {
      const y = cadre.top - origine.top + fontBoundingBoxAscent;
      const place = { x: cadre.left - origine.left, y, l: cadre.width, haut: y - 0.8 * lettres.taille, bas: y + 0.25 * lettres.taille };
      mots.push({ texte: casse(texte), ...place, ...lettres });
    }
  }
  return mots;
}

function bordures(style: CSSStyleDeclaration, { x, y, l, h }: Omit<Boite, "couleur">): Boite[] {
  const [trait, rayon] = [nombre(style.borderTopWidth), arrondir(style.borderTopLeftRadius, l, h)];
  if (trait && rayon > trait && style.borderWidth === style.borderTopWidth) return [{ x, y, l, h, couleur: decoder(style.borderTopColor), rayon, trait }];
  const [haut, droite, bas, gauche] = ["Top", "Right", "Bottom", "Left"].map((cote) => nombre(style.getPropertyValue(`border-${cote}-width`)));
  return [
    { x, y, l, h: haut, couleur: decoder(style.borderTopColor) },
    { x: x + l - droite, y, l: droite, h, couleur: decoder(style.borderRightColor) },
    { x, y: y + h - bas, l, h: bas, couleur: decoder(style.borderBottomColor) },
    { x, y, l: gauche, h, couleur: decoder(style.borderLeftColor) },
  ];
}

const nombre = Number.parseFloat;
const arrondir = (rayon: string, l: number, h: number) => Math.min(rayon.endsWith("%") ? (nombre(rayon) / 100) * l : nombre(rayon), l / 2, h / 2);

const lirePolygone = (decoupe: string) => {
  const sommets = /^polygon\((.*)\)$/.exec(decoupe)?.[1].split(",");
  return sommets?.map((sommet) => sommet.trim().split(" ").map(nombre));
};

function puce(element: Element, { x, y }: { x: number; y: number }): Boite[] {
  const style = getComputedStyle(element, "::before");
  if (style.content === "none" || style.position !== "absolute") return [];
  const [l, h] = [nombre(style.width), nombre(style.height)];
  const retrait = nombre(getComputedStyle(element).borderLeftWidth);
  const cadre = { x: x + retrait + nombre(style.left), y: y + nombre(style.top), l, h };
  const plein = { ...cadre, couleur: decoder(style.backgroundColor), rayon: arrondir(style.borderTopLeftRadius, l, h), sommets: lirePolygone(style.clipPath) };
  return [plein, ...bordures(style, cadre)];
}

function estSouligne(texte: Text, feuille: HTMLElement) {
  for (let element = texte.parentElement; element && element !== feuille; element = element.parentElement)
    if (getComputedStyle(element).textDecorationLine.includes("underline")) return true;
  return false;
}

function soulignes(feuille: HTMLElement, origine: DOMRect): Boite[] {
  const zone = document.createRange();
  return textesDe(feuille)
    .filter((texte) => texte.data.trim() && estSouligne(texte, feuille))
    .flatMap((texte) => {
      const { color, fontSize } = getComputedStyle(texte.parentElement as Element);
      const trait = nombre(fontSize) / 16;
      zone.selectNodeContents(texte);
      const cadres = [...zone.getClientRects()];
      return cadres.map(({ left, bottom, width }) => ({
        ...{ x: left - origine.left, y: bottom - origine.top - trait * 2, l: width, h: trait },
        couleur: decoder(color),
      }));
    });
}

const COUCHES = [":is(header, .corps, aside, .bande)", ".decor *", "*"];

export function releverBoites(feuille: HTMLElement): Boite[] {
  const origine = feuille.getBoundingClientRect();
  const boites = [...new Set([feuille, ...COUCHES.flatMap((couche) => [...feuille.querySelectorAll(couche)])])].flatMap((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const cadre = { x: left - origine.left, y: top - origine.top, l: width, h: height };
    const style = getComputedStyle(element);
    return [
      {
        ...cadre,
        fond: element === feuille || element.matches(COUCHES[0]),
        couleur: decoder(style.backgroundColor),
        rayon: arrondir(style.borderTopLeftRadius, width, height),
      },
      ...bordures(style, cadre),
      ...puce(element, cadre),
    ];
  });
  return [...boites, ...soulignes(feuille, origine)].filter(({ l, h, couleur }) => l > 0 && h > 0 && couleur[3] > 0);
}

export function releverImages(feuille: HTMLElement): Image[] {
  const origine = feuille.getBoundingClientRect();
  return [...feuille.querySelectorAll("img")].map((image) => {
    const { left, top, width, height } = image.getBoundingClientRect();
    const rayon = arrondir(getComputedStyle(image).borderTopLeftRadius, width, height);
    return { x: left - origine.left, y: top - origine.top, l: width, h: height, source: image.src, rayon };
  });
}

/** Icônes tracées, à redessiner dans le PDF. */
export function releverDessins(feuille: HTMLElement): Dessin[] {
  const origine = feuille.getBoundingClientRect();
  return [...feuille.querySelectorAll<SVGSVGElement>("svg.icone")].map((icone) => {
    const { left, top, height } = icone.getBoundingClientRect();
    const trace = icone.querySelector("path")?.getAttribute("d") ?? "";
    const couleur = decoder(getComputedStyle(icone).color);
    return { x: left - origine.left, y: top - origine.top, echelle: height / icone.viewBox.baseVal.height, trace, couleur };
  });
}

/** Formes d'un CV importé, à redessiner sous le texte. */
export function releverTraces(feuille: HTMLElement): Dessin[] {
  const origine = feuille.getBoundingClientRect();
  const lire = (couleur: string | null) => (couleur && couleur !== "none" ? decoder(couleur) : undefined);
  return [...feuille.querySelectorAll<SVGSVGElement>("svg.traces")].flatMap((dessin) => {
    const { left, top, width } = dessin.getBoundingClientRect();
    const place = { x: left - origine.left, y: top - origine.top, echelle: width / dessin.viewBox.baseVal.width };
    return [...dessin.querySelectorAll("path")].map((trace) => ({
      ...place,
      ...{ trace: trace.getAttribute("d") ?? "", couleur: lire(trace.getAttribute("fill")), bord: lire(trace.getAttribute("stroke")) },
      epais: nombre(trace.getAttribute("stroke-width") ?? "") || undefined,
    }));
  });
}

export function releverLiens(feuille: HTMLElement): Lien[] {
  const origine = feuille.getBoundingClientRect();
  return [...feuille.querySelectorAll<HTMLAnchorElement>("a[href]")].flatMap((lien) =>
    [...lien.getClientRects()].map(({ left, top, width, height }) => ({
      ...{ x: left - origine.left, y: top - origine.top, l: width, h: height },
      adresse: lien.getAttribute("href") as string,
    })),
  );
}
