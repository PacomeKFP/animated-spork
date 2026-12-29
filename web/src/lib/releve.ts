import type { Graisse, Police } from "@/lib/polices";

export type Couleur = [number, number, number, number];
export type Mot = {
  texte: string;
  x: number;
  y: number;
  haut: number;
  bas: number;
  taille: number;
  police: Police;
  graisse: Graisse;
  approche: number;
  couleur: Couleur;
};
export type Boite = { x: number; y: number; l: number; h: number; couleur: Couleur; rayon?: number; trait?: number };
export type Image = { x: number; y: number; l: number; h: number; source: string; rayon: number };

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
  const graisse: Graisse = Number(fontWeight) >= 700 ? "700" : fontStyle === "italic" ? "italique" : fontWeight === "600" ? "600" : "400";
  const police = /CV ([\w-]+)/.exec(fontFamily)?.[1] as Police;
  return { police, graisse, taille: Number.parseFloat(fontSize), approche: Number.parseFloat(letterSpacing) || 0, couleur: decoder(color) };
}

function* morceaux(noeud: Text) {
  const zone = document.createRange();
  for (const { index, 0: mot } of noeud.data.matchAll(/\S+/g)) {
    const bout = index + mot.length;
    for (let debut = index, fin = bout; debut < bout; debut = fin, fin = bout) {
      zone.setStart(noeud, debut);
      zone.setEnd(noeud, fin);
      while (fin > debut + 1 && zone.getClientRects().length > 1) zone.setEnd(noeud, --fin);
      const [cadre] = zone.getClientRects();
      if (cadre) yield { texte: noeud.data.slice(debut, fin), cadre };
    }
  }
}

export function releverMots(feuille: HTMLElement): Mot[] {
  const origine = feuille.getBoundingClientRect();
  const noeuds = document.createTreeWalker(feuille, NodeFilter.SHOW_TEXT);
  const mots: Mot[] = [];
  while (noeuds.nextNode()) {
    const style = getComputedStyle(noeuds.currentNode.parentElement as Element);
    const lettres = lireLettres(style);
    const casse = (texte: string) => (style.textTransform === "uppercase" ? texte.toLocaleUpperCase("fr") : texte);
    pinceau.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const { fontBoundingBoxAscent } = pinceau.measureText("x");
    for (const { texte, cadre } of morceaux(noeuds.currentNode as Text)) {
      const haut = cadre.top - origine.top;
      const place = { x: cadre.left - origine.left, y: haut + fontBoundingBoxAscent, haut, bas: haut + cadre.height };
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

function puce(element: Element, { x, y }: { x: number; y: number }): Boite[] {
  const { left, top, width, height, borderRadius, backgroundColor, content, position } = getComputedStyle(element, "::before");
  if (content === "none" || position !== "absolute") return [];
  const [l, h] = [nombre(width), nombre(height)];
  const retrait = nombre(getComputedStyle(element).borderLeftWidth);
  return [{ x: x + retrait + nombre(left), y: y + nombre(top), l, h, couleur: decoder(backgroundColor), rayon: arrondir(borderRadius, l, h) }];
}

function soulignes(feuille: HTMLElement, origine: DOMRect): Boite[] {
  return [...feuille.querySelectorAll("u")].flatMap((element) => {
    const { color, fontSize } = getComputedStyle(element);
    const trait = nombre(fontSize) / 16;
    const placer = ({ left, bottom, width }: DOMRect) => ({
      x: left - origine.left,
      y: bottom - origine.top - trait * 2,
      l: width,
      h: trait,
      couleur: decoder(color),
    });
    return [...element.getClientRects()].map(placer);
  });
}

const COUCHES = [":scope > :is(header, .corps, aside)", ".decor *", "*"];

export function releverBoites(feuille: HTMLElement): Boite[] {
  const origine = feuille.getBoundingClientRect();
  const boites = [...new Set([feuille, ...COUCHES.flatMap((couche) => [...feuille.querySelectorAll(couche)])])].flatMap((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const cadre = { x: left - origine.left, y: top - origine.top, l: width, h: height };
    const style = getComputedStyle(element);
    return [
      { ...cadre, couleur: decoder(style.backgroundColor), rayon: arrondir(style.borderTopLeftRadius, width, height) },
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
