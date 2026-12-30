import type { Portrait } from "@/import/rassembler";

type Image = { width: number; height: number; bitmap?: ImageBitmap; data?: Uint8ClampedArray };
const COTE = 480;

/** La photo est l'image de taille moyenne et presque carrée la plus grande de la page. */
export const choisirPortrait = (images: Portrait[]) =>
  images.filter(({ l, h }) => l > 36 && l < 260 && h / l > 0.7 && h / l < 1.6).sort((a, b) => b.l * b.h - a.l * a.h)[0] as Portrait | undefined;

function peindre({ width, height, bitmap, data }: Image) {
  const toile = new OffscreenCanvas(width, height);
  const pinceau = toile.getContext("2d") as OffscreenCanvasRenderingContext2D;
  if (bitmap) pinceau.drawImage(bitmap, 0, 0);
  else if (data) {
    const pixels = pinceau.createImageData(width, height);
    const pas = data.length / (width * height);
    for (let rang = 0; rang < width * height; rang++)
      pixels.data.set([data[rang * pas], data[rang * pas + 1], data[rang * pas + 2], pas === 4 ? data[rang * pas + 3] : 255], rang * 4);
    pinceau.putImageData(pixels, 0, 0);
  }
  return toile;
}

/** Extrait la partie visible d'une image du fichier. */
export async function extraire({ page, nom, x, y, l, h, entiere }: Portrait) {
  const image = await new Promise<Image>((resoudre) => page.objs.get(nom, resoudre));
  const source = peindre(image);
  const [ex, ey] = [image.width / entiere.l, image.height / entiere.h];
  const reduction = Math.min(1, COTE / Math.max(l * ex, h * ey));
  const toile = document.createElement("canvas");
  Object.assign(toile, { width: Math.round(l * ex * reduction), height: Math.round(h * ey * reduction) });
  toile.getContext("2d")?.drawImage(source, (x - entiere.x) * ex, (y - entiere.y) * ey, l * ex, h * ey, 0, 0, toile.width, toile.height);
  return toile.toDataURL("image/jpeg", 0.88);
}
