import { colorer, ecart, fond, lire, type Points, parcourir, sombre, type Zone } from "@/lib/couleurs";
import { dessiner } from "@/lib/dessin";
import { POLICES } from "@/lib/polices";
import { type Axe, BASE, FORMES_DE_THEME, type Style } from "@/lib/styles";

const L = 210;
const H = 297;
const PARTAGE = 0.35;
const FIN = 2;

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
  const encre = (x: number, y: number) => ecart(lire(points, x, y), papier) > 60;
  const lignes = (x0: number, x1: number) =>
    Array.from({ length: 180 }, (_, rang) => rang + 90).filter((y) => [...parcourir({ x0, x1, y0: y, y1: y + 1 })].some(([a, b]) => encre(a, b))).length;
  for (let x = 58; x < 153; x++) if (lignes(x, x + 4) < 4 && Math.min(lignes(0, x), lignes(x + 4, L)) > lignes(0, L) * PARTAGE) return x + 2;
  return 0;
}

function centre(points: Points, papier: number[], bas: number) {
  const encres = [...parcourir({ x0: 0, x1: L, y0: 4, y1: bas })].filter(([x, y]) => ecart(lire(points, x, y), papier) > 90).map(([x]) => x);
  const milieu = encres.reduce((somme, x) => somme + x, 0) / (encres.length || 1);
  return Math.abs(milieu - L / 2) < 9 && Math.min(...encres) > 25;
}

function filets(points: Points, papier: number[], { x0, x1 }: Pick<Zone, "x0" | "x1">) {
  const trait = (y: number) => {
    const ligne = [...parcourir({ x0, x1, y0: y, y1: y + 1 })].map(([a, b]) => lire(points, a, b));
    const moyenne = [0, 1, 2].map((canal) => ligne.reduce((somme, rvb) => somme + rvb[canal], 0) / ligne.length);
    return ecart(moyenne, papier) > 20 && ligne.every((rvb) => ecart(rvb, moyenne) < 30);
  };
  return Array.from({ length: 200 }, (_, rang) => rang + 70).filter((y) => trait(y) && !trait(y - 2) && !trait(y + 2)).length;
}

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

function deviner(points: Points, fins: Points): Partial<Style> {
  const papier = fond(points, { x0: 20, x1: L - 20, y0: 110, y1: 280 });
  const { bandeau, gauche, droite } = reperer(points, papier);
  const colonne = diviser(points, papier, gauche, droite);
  const fondEntete = bandeau > 18 ? fond(points, { x0: 12, x1: L - 12, y0: 4, y1: bandeau }) : papier;
  const entete = bandeau > 18 ? (sombre(fondEntete) ? "bandeau" : "pale") : centre(points, papier, 40) ? "centre" : "simple";
  const { disposition, largeur, cote } = colonne;
  const range = cote !== "aucun" && bandeau < 18;
  const centree = !range && centre(points, fondEntete, bandeau > 18 ? bandeau - 3 : 40);
  return {
    ...colorer(fins, papier, [colonne.fond, fondEntete]),
    ...{ disposition, largeur, cote },
    entete: range ? "cote" : entete,
    alignement: centree ? "centre" : "gauche",
    titres: filets(points, papier, colonne.corps) > 1 ? "souligne" : "nu",
  };
}

const LETTRES = Object.keys(POLICES);
const valeurs = (axe: Axe) => Object.keys(FORMES_DE_THEME[axe].choix);
const DETAILS = {
  parcours: ["simple", "frise"],
  ornement: ["aucun", "lisere", "cadre"],
  ...Object.fromEntries((["competences", "puces"] as Axe[]).map((axe) => [axe, valeurs(axe)])),
};

export async function lireImage(fichier: File): Promise<{ style: Style; apercu: string; choix: Record<string, string[]> }> {
  const { source, lettres } = await dessiner(fichier);
  const reduire = (l: number, h: number) => {
    const toile = Object.assign(document.createElement("canvas"), { width: l, height: h });
    const pinceau = toile.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
    pinceau.imageSmoothingQuality = "high";
    pinceau.drawImage(source, 0, 0, source.width, Math.min(source.height, (source.width * H) / L), 0, 0, l, h);
    return { toile, pinceau };
  };
  const relever = (l: number, h: number): Points => ({ l, h, pixels: reduire(l, h).pinceau.getImageData(0, 0, l, h).data });
  const style = { ...BASE, ...deviner(relever(L, H), relever(L * FIN, H * FIN)), ...lettres, modele: `perso-${crypto.randomUUID().slice(0, 8)}` };
  return {
    style,
    apercu: reduire(L * 4, H * 4).toile.toDataURL("image/jpeg", 0.8),
    choix: { ...(style.titres === "nu" ? { titres: valeurs("titres") } : {}), ...DETAILS, ...(lettres.police ? {} : { police: LETTRES, titrage: LETTRES }) },
  };
}
