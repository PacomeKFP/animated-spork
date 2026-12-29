import { lireLettres } from "@/lib/lettres";
import type { Style } from "@/lib/styles";

type Dessin = { source: ImageBitmap | HTMLCanvasElement; lettres: Partial<Style> };

async function dessinerPdf(fichier: File): Promise<Dessin> {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const page = await (await getDocument({ data: await fichier.arrayBuffer(), fontExtraProperties: true }).promise).getPage(1);
  const viewport = page.getViewport({ scale: 1.6 });
  const canvas = Object.assign(document.createElement("canvas"), { width: viewport.width, height: viewport.height });
  const canvasContext = canvas.getContext("2d", { alpha: true }) as CanvasRenderingContext2D;
  await page.render({ canvas: null, canvasContext, viewport }).promise;
  return { source: canvas, lettres: await lireLettres(page) };
}

export const estPdf = ({ name, type }: File) => type === "application/pdf" || /\.pdf$/i.test(name);

export const dessiner = async (fichier: File): Promise<Dessin> =>
  estPdf(fichier) ? dessinerPdf(fichier) : { source: await createImageBitmap(fichier), lettres: {} };
