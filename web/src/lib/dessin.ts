import { estPdf } from "@/lib/importation";
import { dessinerPage, ouvrirPdf } from "@/lib/lecteurPdf";

/** Image d'un CV : une photo, une capture ou la première page d'un PDF. */
export const dessiner = async (fichier: File): Promise<ImageBitmap | HTMLCanvasElement> =>
  estPdf(fichier) ? (await dessinerPage(await ouvrirPdf(fichier), 1, 1.6)).canvas : createImageBitmap(fichier);
