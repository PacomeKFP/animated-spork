import { estPdf } from "@/lib/dessin";
import { lireImage } from "@/lib/image";
import { appeler } from "@/lib/session";
import type { Style, Theme } from "@/lib/styles";

const CLE = "cv-importe";

/** Relève le style d'un CV en PDF et en fait le thème par défaut de la personne. */
export async function donnerStyle(personne: string, fichier: File) {
  if (!estPdf(fichier)) throw new Error("Le style se relève sur un PDF.");
  const { style, apercu, choix } = await lireImage(fichier);
  await appeler(`/api/admin/personnes/${personne}/apparence`, "PUT", { style: { ...style, modele: CLE }, apercu, choix });
}

export const themeImporte = (style: Style | null): Theme[] => (style ? [{ cle: CLE, nom: "CV importé", genre: "CV importé", style }] : []);
