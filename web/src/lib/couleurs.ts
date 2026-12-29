import { luminosite } from "@/lib/styles";

export type Points = { l: number; h: number; pixels: Uint8ClampedArray };
export type Zone = { x0: number; x1: number; y0: number; y1: number };

const PRESENCE = 40;
const ENCRE = [31, 41, 51];
export const hexa = (rvb: number[]) => `#${rvb.map((valeur) => Math.round(valeur).toString(16).padStart(2, "0")).join("")}`;
export const ecart = (a: number[], b: number[]) => Math.hypot(...a.map((valeur, rang) => valeur - b[rang]));
export const sombre = (rvb: number[]) => luminosite(hexa(rvb)) < 160;
const saturation = (rvb: number[]) => Math.max(...rvb) - Math.min(...rvb);
export const lire = ({ l, pixels }: Points, x: number, y: number) => [...pixels.subarray((y * l + x) * 4, (y * l + x) * 4 + 3)];

export function* parcourir({ x0, x1, y0, y1 }: Zone) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) yield [x, y];
}

function dominantes(points: Points, zone: Zone) {
  const groupes = new Map<string, { nombre: number; somme: number[] }>();
  for (const [x, y] of parcourir(zone)) {
    const rvb = lire(points, x, y);
    const cle = rvb.map((valeur) => valeur >> 4).join();
    const groupe = groupes.get(cle) ?? { nombre: 0, somme: [0, 0, 0] };
    groupes.set(cle, { nombre: groupe.nombre + 1, somme: groupe.somme.map((total, rang) => total + rvb[rang]) });
  }
  return [...groupes.values()].sort((a, b) => b.nombre - a.nombre).map(({ nombre, somme }) => ({ nombre, rvb: somme.map((total) => total / nombre) }));
}

export const fond = (points: Points, zone: Zone) => dominantes(points, zone)[0].rvb;

function nuance([r, v, b]: number[]) {
  return (Math.atan2(Math.sqrt(3) * (v - b), 2 * r - v - b) * 180) / Math.PI;
}

const memeNuance = (a: number[], b: number[]) => Math.abs(((nuance(a) - nuance(b) + 540) % 360) - 180) < 25;

/** Teinte et accent d'un CV, lus sur les fonds colorés puis sur les encres. */
export function colorer(points: Points, papier: number[], fonds: number[][]) {
  const encres = dominantes(points, { x0: 0, x1: points.l, y0: 0, y1: points.h }).filter(({ nombre }) => nombre > PRESENCE);
  const vives = encres.map(({ rvb }) => rvb).filter((rvb) => saturation(rvb) > 45 && luminosite(hexa(rvb)) < 205);
  const franche = (rvb?: number[]) => rvb && vives.filter((autre) => memeNuance(autre, rvb)).reduce((a, b) => (saturation(b) > saturation(a) ? b : a), rvb);
  const [noire] = encres.map(({ rvb }) => rvb).sort((a, b) => luminosite(hexa(a)) - luminosite(hexa(b)));
  const teinte = fonds.find(sombre) ?? franche(vives[0]) ?? (sombre(noire) ? noire : ENCRE);
  const accent = franche(vives.find((rvb) => !memeNuance(rvb, teinte))) ?? teinte;
  return { teinte: hexa(teinte), accent: hexa(accent), papier: luminosite(hexa(papier)) > 235 ? hexa(papier) : "#ffffff" };
}
