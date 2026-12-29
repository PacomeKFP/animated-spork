import { dessinerPage, ouvrirPdf } from "@/lib/lecteurPdf";
import { lireLettres } from "@/lib/lettres";
import type { Style } from "@/lib/styles";

type Dessin = { source: ImageBitmap | HTMLCanvasElement; lettres: Partial<Style> };

async function dessinerPdf(fichier: File): Promise<Dessin> {
  const { page, canvas } = await dessinerPage(await ouvrirPdf(fichier), 1, 1.6);
  return { source: canvas, lettres: await lireLettres(page) };
}

export const estPdf = ({ name, type }: File) => type === "application/pdf" || /\.pdf$/i.test(name);

export const dessiner = async (fichier: File): Promise<Dessin> =>
  estPdf(fichier) ? dessinerPdf(fichier) : { source: await createImageBitmap(fichier), lettres: {} };
