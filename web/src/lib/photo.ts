const COTE = 360;

export async function reduirePhoto(fichier: File) {
  const image = await createImageBitmap(fichier);
  const cote = Math.min(image.width, image.height);
  const toile = document.createElement("canvas");
  toile.width = COTE;
  toile.height = COTE;
  toile.getContext("2d")?.drawImage(image, (image.width - cote) / 2, (image.height - cote) / 3, cote, cote, 0, 0, COTE, COTE);
  return toile.toDataURL("image/jpeg", 0.85);
}
