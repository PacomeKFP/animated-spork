import { BASE, luminosite, type Style } from "@/lib/styles";

type Points = { l: number; h: number; pixels: Uint8ClampedArray };
type Zone = { x0: number; x1: number; y0: number; y1: number };

const L = 210;
const H = 297;
const hexa = (rvb: number[]) => `#${rvb.map((valeur) => Math.round(valeur).toString(16).padStart(2, "0")).join("")}`;
const ecart = (a: number[], b: number[]) => Math.hypot(...a.map((valeur, rang) => valeur - b[rang]));
const saturation = (rvb: number[]) => Math.max(...rvb) - Math.min(...rvb);
const lire = ({ l, pixels }: Points, x: number, y: number) => [...pixels.subarray((y * l + x) * 4, (y * l + x) * 4 + 3)];

function* parcourir({ x0, x1, y0, y1 }: Zone) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) yield [x, y];
}

function dominantes(points: Points, zone: Zone, garder: (rvb: number[]) => boolean = () => true) {
  const groupes = new Map<string, { nombre: number; somme: number[] }>();
  for (const [x, y] of parcourir(zone)) {
    const rvb = lire(points, x, y);
    if (!garder(rvb)) continue;
    const cle = rvb.map((valeur) => valeur >> 4).join();
    const groupe = groupes.get(cle) ?? { nombre: 0, somme: [0, 0, 0] };
    groupes.set(cle, { nombre: groupe.nombre + 1, somme: groupe.somme.map((total, rang) => total + rvb[rang]) });
  }
  return [...groupes.values()].sort((a, b) => b.nombre - a.nombre).map(({ nombre, somme }) => ({ nombre, rvb: somme.map((total) => total / nombre) }));
}

const fond = (points: Points, zone: Zone) => dominantes(points, zone)[0].rvb;

function mesurer(taille: number, tester: (rang: number) => boolean) {
  let fin = 0;
  for (let rang = 0, ratees = 0; rang < taille && ratees < 4; rang++)
    if (tester(rang)) {
      fin = rang + 1;
      ratees = 0;
    } else ratees++;
  return fin;
}

function reperer(points: Points, papier: number[]) {
  const colore = (zone: Zone) => ecart(fond(points, zone), papier) > 14;
  const colonne = (x: number) => colore({ x0: x, x1: x + 1, y0: 110, y1: 270 });
  const bandeau = mesurer(110, (y) => colore({ x0: 12, x1: L - 12, y0: y, y1: y + 1 }));
  return { bandeau, gauche: mesurer(100, (rang) => colonne(4 + rang)), droite: mesurer(100, (rang) => colonne(L - 5 - rang)) };
}

function gouttiere(points: Points, papier: number[]) {
  const vide = (x: number) => [...parcourir({ x0: x, x1: x + 1, y0: 90, y1: 270 })].filter(([a, b]) => ecart(lire(points, a, b), papier) > 60).length < 4;
  for (const rang of Array.from({ length: 95 }, (_, position) => position + 58)) if ([0, 1, 2, 3].every((pas) => vide(rang + pas))) return rang + 2;
  return 0;
}

function colorer(points: Points, papier: number[], fonds: number[][]) {
  const feuille = { x0: 0, x1: L, y0: 0, y1: H };
  const vives = dominantes(points, feuille, (rvb) => saturation(rvb) > 45 && luminosite(hexa(rvb)) < 205).map(({ rvb }) => rvb);
  const sombres = dominantes(points, feuille, (rvb) => ecart(rvb, papier) > 150).map(({ rvb }) => rvb);
  const teinte = fonds.find((rvb) => luminosite(hexa(rvb)) < 160) ?? vives[0] ?? sombres[0] ?? [31, 41, 51];
  const accent = vives.find((rvb) => ecart(rvb, teinte) > 70) ?? teinte;
  return { teinte: hexa(teinte), accent: hexa(accent), papier: luminosite(hexa(papier)) > 235 ? hexa(papier) : "#ffffff" };
}

function centre(points: Points, papier: number[], bas: number) {
  const encres = [...parcourir({ x0: 0, x1: L, y0: 4, y1: bas })].filter(([x, y]) => ecart(lire(points, x, y), papier) > 90).map(([x]) => x);
  const milieu = encres.reduce((somme, x) => somme + x, 0) / (encres.length || 1);
  return Math.abs(milieu - L / 2) < 9 && Math.min(...encres) > 25;
}

function filets(points: Points, papier: number[], { x0, x1 }: Pick<Zone, "x0" | "x1">) {
  const plein = (y: number) =>
    [...parcourir({ x0, x1, y0: y, y1: y + 1 })].filter(([a, b]) => ecart(lire(points, a, b), papier) > 25).length > (x1 - x0) * 0.85;
  return Array.from({ length: 200 }, (_, rang) => rang + 70).filter((y) => plein(y) && !plein(y - 2) && !plein(y + 2)).length;
}

const sombre = (rvb: number[]) => luminosite(hexa(rvb)) < 160;

function diviser(points: Points, papier: number[], gauche: number, droite: number) {
  const teintee = Math.max(gauche, droite) > 35;
  const coupe = teintee ? (gauche > droite ? gauche : L - droite) : gouttiere(points, papier);
  if (!coupe) return { disposition: "simple", largeur: 1, cote: "aucun", fond: papier, corps: { x0: 25, x1: L - 25 } };
  const aGauche = coupe < L / 2;
  const teinte = teintee ? fond(points, aGauche ? { x0: 4, x1: coupe, y0: 120, y1: 270 } : { x0: coupe, x1: L - 4, y0: 120, y1: 270 }) : papier;
  return {
    disposition: aGauche ? "gauche" : "droite",
    largeur: Math.min(1.35, Math.max(0.75, (aGauche ? coupe : L - coupe) / 63)),
    cote: teintee ? (sombre(teinte) ? "plein" : "pale") : "aucun",
    fond: teinte,
    corps: aGauche ? { x0: coupe + 12, x1: L - 20 } : { x0: 20, x1: coupe - 12 },
  };
}

function deviner(points: Points): Partial<Style> {
  const papier = fond(points, { x0: 20, x1: L - 20, y0: 110, y1: 280 });
  const { bandeau, gauche, droite } = reperer(points, papier);
  const colonne = diviser(points, papier, gauche, droite);
  const fondEntete = bandeau > 18 ? fond(points, { x0: 12, x1: L - 12, y0: 4, y1: bandeau }) : papier;
  const entete = bandeau > 18 ? (sombre(fondEntete) ? "bandeau" : "pale") : centre(points, papier, 40) ? "centre" : "simple";
  const { disposition, largeur, cote } = colonne;
  return {
    ...colorer(points, papier, [colonne.fond, fondEntete]),
    ...{ disposition, largeur, cote },
    entete: cote !== "aucun" && bandeau < 18 ? "cote" : entete,
    titres: filets(points, papier, colonne.corps) > 1 ? "souligne" : "nu",
  };
}

async function dessiner(fichier: File) {
  if (fichier.type !== "application/pdf") return createImageBitmap(fichier);
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const page = await (await getDocument({ data: await fichier.arrayBuffer() }).promise).getPage(1);
  const viewport = page.getViewport({ scale: 1.6 });
  const canvas = Object.assign(document.createElement("canvas"), { width: viewport.width, height: viewport.height });
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

export async function lireImage(fichier: File): Promise<{ style: Style; apercu: string }> {
  const source = await dessiner(fichier);
  const reduire = (l: number, h: number) => {
    const toile = Object.assign(document.createElement("canvas"), { width: l, height: h });
    const pinceau = toile.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    pinceau.drawImage(source, 0, 0, source.width, Math.min(source.height, (source.width * H) / L), 0, 0, l, h);
    return { toile, pinceau };
  };
  const pixels = reduire(L, H).pinceau.getImageData(0, 0, L, H).data;
  const style = { ...BASE, ...deviner({ l: L, h: H, pixels }), modele: `perso-${crypto.randomUUID().slice(0, 8)}` };
  return { style, apercu: reduire(L * 4, H * 4).toile.toDataURL("image/jpeg", 0.8) };
}
