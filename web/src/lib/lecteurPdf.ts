export async function ouvrirPdf(fichier: Blob) {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  return getDocument({ data: await fichier.arrayBuffer(), fontExtraProperties: true }).promise;
}

type Document = Awaited<ReturnType<typeof ouvrirPdf>>;

export async function dessinerPage(document: Document, rang: number, scale: number) {
  const page = await document.getPage(rang);
  const viewport = page.getViewport({ scale });
  const canvas = globalThis.document.createElement("canvas");
  Object.assign(canvas, { width: viewport.width, height: viewport.height });
  const canvasContext = canvas.getContext("2d", { alpha: true }) as CanvasRenderingContext2D;
  await page.render({ canvas: null, canvasContext, viewport }).promise;
  return { page, canvas };
}

/** Pages du PDF telles qu'elles seront téléchargées, en images. */
export async function voirPages(fichier: Blob) {
  const document = await ouvrirPdf(fichier);
  const rangs = Array.from({ length: document.numPages }, (_, rang) => rang + 1);
  return Promise.all(rangs.map(async (rang) => (await dessinerPage(document, rang, 2)).canvas.toDataURL("image/png")));
}
