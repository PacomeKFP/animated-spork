import type { CvDocument } from "@/lib/cv";
import { ouvrirPdf } from "@/lib/lecteurPdf";

export const estPdf = ({ name, type }: File) => type === "application/pdf" || /\.pdf$/i.test(name);

/** Reproduit un CV en PDF sous forme modifiable. Un scan ou un autre format ne donne rien : son texte sert alors à composer un CV. */
export async function reprendreCv(fichier: File): Promise<CvDocument | null> {
  if (!estPdf(fichier)) return null;
  const [{ importer }, { OPS }] = await Promise.all([import("@/import/importer"), import("pdfjs-dist")]);
  const { cv } = await importer(await ouvrirPdf(fichier), OPS).catch(() => ({ cv: null }));
  return cv && { ...cv, propre: true };
}

/** Un fichier et son document, prêts à être envoyés au serveur. */
export async function joindreCv(formulaire: FormData, fichier: File) {
  const document = await reprendreCv(fichier);
  formulaire.set("fichier", fichier);
  if (document) formulaire.set("document", JSON.stringify(document));
  return document;
}
