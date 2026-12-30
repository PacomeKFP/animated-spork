import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { type Ligne, releverLignes } from "@/import/lignes";
import { appliquer, encadrer, type Matrice } from "@/import/matrices";
import { LARGEUR_A4, type Vignette } from "@/import/plume";
import { lireFontes, type Mesurer } from "@/import/polices";
import type { Lien } from "@/import/textes";
import { lireTraces } from "@/import/traces";

export type Ops = typeof import("pdfjs-dist").OPS;
export type Portrait = Vignette & { page: PDFPageProxy };
/** Une page du fichier : première et dernière lignes d'écriture dans le texte continu, et distance ajoutée pour l'y placer. */
export type Feuillet = { numero: number; debut: number; fin: number; decalage: number };

const PAGES = 3;

async function lireLiens(page: PDFPageProxy, decalage: number): Promise<Lien[]> {
  const [a, b, c, d, e, f] = page.getViewport({ scale: LARGEUR_A4 / page.view[2] }).transform;
  const matrice: Matrice = [a, b, c, d, e, f + decalage];
  const annotations: { url?: string; unsafeUrl?: string; rect: number[] }[] = await page.getAnnotations();
  return annotations.flatMap(({ url, unsafeUrl, rect: [x1, y1, x2, y2] }) => {
    const adresse = url ?? unsafeUrl;
    return adresse ? [{ ...encadrer([appliquer(matrice, x1, y1), appliquer(matrice, x2, y2)]), adresse }] : [];
  });
}

/** Le texte de la page suivante reprend au même rythme sous la dernière ligne, sans le blanc des marges. */
function reprendre(lignes: Ligne[]) {
  const { y, taille } = lignes.reduce((une, autre) => (autre.y > une.y ? autre : une));
  const avant = Math.max(0, ...lignes.map((ligne) => ligne.y).filter((hauteur) => hauteur < y - taille / 2));
  return y + Math.min(Math.max(y - avant, 1.2 * taille), 2 * taille);
}

async function lirePage(document: PDFDocumentProxy, numero: number, ops: Ops, reprise: number, mesurer?: Mesurer) {
  const page = await document.getPage(numero);
  const ecrites = reprise ? (await lireTraces(page, ops)).signes.filter(({ texte }) => texte.trim()) : [];
  const decalage = ecrites.length ? reprise - Math.min(...ecrites.map(({ y }) => y)) : 0;
  const { signes, formes, images } = await lireTraces(page, ops, decalage);
  const lignes = releverLignes(signes, await lireFontes(page, signes, mesurer));
  const hauteurs = lignes.map(({ y }) => y);
  return {
    feuillet: { numero, debut: Math.min(...hauteurs), fin: Math.max(...hauteurs), decalage },
    hauteur: (page.view[3] * LARGEUR_A4) / page.view[2],
    ...{ lignes, formes, images: images.map((image) => ({ ...image, page })), liens: await lireLiens(page, decalage) },
  };
}

/** Lit les pages les unes à la suite des autres, comme une seule longue page. */
export async function lirePages(document: PDFDocumentProxy, ops: Ops, mesurer?: Mesurer) {
  const pages: Awaited<ReturnType<typeof lirePage>>[] = [];
  for (let numero = 1; numero <= Math.min(PAGES, document.numPages); numero++) {
    const page = await lirePage(document, numero, ops, pages.length ? reprendre(pages[pages.length - 1].lignes) : 0, mesurer);
    if (page.lignes.length) pages.push(page);
  }
  const { info } = (await document.getMetadata()) as { info: { Producer?: string } };
  const { hauteur, feuillet } = pages[pages.length - 1];
  return {
    format: { largeur: LARGEUR_A4, page: hauteur, hauteur: feuillet.decalage + hauteur, feuillets: pages.map((page) => page.feuillet) },
    lignes: pages.flatMap(({ lignes }) => lignes),
    formes: pages.flatMap(({ formes }) => formes),
    images: pages.flatMap(({ images }) => images),
    contexte: { liens: pages.flatMap(({ liens }) => liens), cesures: /tex/i.test(info.Producer ?? "") },
  };
}
