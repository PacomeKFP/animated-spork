import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Ligne } from "@/import/lignes";
import type { Plage } from "@/import/matrices";
import type { Feuillet } from "@/import/pages";
import { LARGEUR_A4 } from "@/import/plume";
import { dessinerPage } from "@/lib/lecteurPdf";

const FINESSE = 4;
const CONTRASTE = 90;

/** Mesure ce qui est vraiment dessiné dans une petite zone : une lettre ne remplit pas toute la place qu'elle prend. */
async function ouvrirEncre(document: PDFDocumentProxy, numero: number) {
  const page = await document.getPage(numero);
  const { canvas } = await dessinerPage(document, numero, (FINESSE * LARGEUR_A4) / page.view[2]);
  const pinceau = canvas.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  return ({ x, y, l, h }: Plage): Plage | null => {
    const [largeur, hauteur] = [Math.ceil(l * FINESSE), Math.ceil(h * FINESSE)];
    if (largeur < 1 || hauteur < 1) return null;
    const { data } = pinceau.getImageData(Math.floor(x * FINESSE), Math.floor(y * FINESSE), largeur, hauteur);
    const encres: [number, number][] = [];
    for (let rang = 0; rang < data.length; rang += 4) {
      const ecart = Math.abs(data[rang] - data[0]) + Math.abs(data[rang + 1] - data[1]) + Math.abs(data[rang + 2] - data[2]);
      if (ecart > CONTRASTE) encres.push([(rang / 4) % largeur, Math.floor(rang / 4 / largeur)]);
    }
    if (!encres.length) return null;
    const [xs, ys] = [encres.map(([a]) => a), encres.map(([, b]) => b)];
    const [gauche, haut] = [Math.min(...xs), Math.min(...ys)];
    const taille = { l: (Math.max(...xs) - gauche + 1) / FINESSE, h: (Math.max(...ys) - haut + 1) / FINESSE };
    return { x: Math.floor(x * FINESSE) / FINESSE + gauche / FINESSE, y: Math.floor(y * FINESSE) / FINESSE + haut / FINESSE, ...taille };
  };
}

const lireZone = (y: number, taille: number, debut: number, fin: number) => ({ x: debut, y: y - taille * 1.05, l: fin - debut, h: taille * 1.4 });

/** Relève la taille et la place exactes des puces et des icônes écrites avec une police de signes. */
export async function preciser(document: PDFDocumentProxy, lignes: Ligne[], feuillets: Feuillet[]) {
  const aPreciser = lignes.filter(({ puce, morceaux: [premier] }) => (puce && !puce.exacte) || premier.icones);
  for (const { numero, debut, fin, decalage } of feuillets) {
    const siennes = aPreciser.filter(({ y }) => y >= debut && y <= fin);
    if (!siennes.length) continue;
    const mesurer = await ouvrirEncre(document, numero);
    const lire = (zone: Plage) => {
      const cadre = mesurer({ ...zone, y: zone.y - decalage });
      return cadre && { ...cadre, y: cadre.y + decalage };
    };
    for (const ligne of siennes) preciserLigne(ligne, lire);
  }
}

function preciserLigne(ligne: Ligne, lire: (zone: Plage) => Plage | null) {
  const { puce, y, taille, x } = ligne;
  const [icone, texte] = ligne.morceaux;
  const cadre = puce && !puce.exacte && lire(lireZone(y, taille, puce.x - puce.taille - 1, Math.min(x - 0.5, puce.x + puce.taille + 1)));
  if (cadre) Object.assign(puce, { x: cadre.x + cadre.l / 2, y: cadre.y + cadre.h / 2, taille: Math.max(cadre.l, cadre.h) });
  const dessin = icone.icones && texte && lire(lireZone(y, taille, icone.x - 1, texte.x - 0.5));
  if (dessin) ligne.icone = { ...dessin, couleur: icone.couleur };
}
