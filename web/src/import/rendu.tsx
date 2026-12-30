import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import Feuille from "@/components/cv/Feuille";
import type { Mesurer } from "@/import/polices";
import type { CvDocument } from "@/lib/cv";
import { famille } from "@/lib/polices";

/** Affiche le CV hors de l'écran, le temps d'y lire quelque chose. */
export async function rendre<T>(cv: CvDocument, lire: (feuille: HTMLElement) => T): Promise<T> {
  const atelier = document.createElement("div");
  atelier.className = "atelier";
  document.body.append(atelier);
  const racine = createRoot(atelier);
  flushSync(() => racine.render(<Feuille cv={cv} />));
  await document.fonts.ready;
  const lu = lire(atelier.querySelector(".feuille") as HTMLElement);
  racine.unmount();
  atelier.remove();
  return lu;
}

const pinceau = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
const REPERE = 100;

/** Largeurs des lettres dans une police de la plateforme, chargée au besoin. */
export const mesurer: Mesurer = async (police, lettres, { gras, demi, italique }) => {
  const choix = `${italique ? "italic" : "normal"} ${gras ? (demi ? 600 : 700) : 400} ${REPERE}px ${famille(police)}`;
  await document.fonts.load(choix);
  pinceau.font = choix;
  return lettres.map((lettre) => pinceau.measureText(lettre).width / REPERE);
};
